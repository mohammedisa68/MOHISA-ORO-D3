
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Language, Surah, Ayah, QuranMode, User } from '../types';
import { decode, decodeAudioData } from '../utils/audioUtils';

interface QuranSectionProps {
  language: Language;
  user: User;
}

const ROBOT_AVATAR = "https://images.unsplash.com/photo-1546776310-eef45dd6d63c?w=200&h=200&fit=crop";

const QuranSection: React.FC<QuranSectionProps> = ({ language, user }) => {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [selectedReciter, setSelectedReciter] = useState<string>('ar.alafasy');
  const [startAyah, setStartAyah] = useState<number>(1);
  const [endAyah, setEndAyah] = useState<number>(7);
  const [mode, setMode] = useState<QuranMode>('learning');
  
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [turn, setTurn] = useState<'user' | 'ai'>('user');
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorIndices, setErrorIndices] = useState<number[]>([]);
  const [retryCount, setRetryCount] = useState(0);

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);

  const getT = (lang: Language) => {
    const base = {
      om: {
        title: "MOHISA QURAN",
        learningMode: "Barachuu (AI Dura)",
        practiceMode: "Mudaarasaa (User Dura)",
        startBtn: "Qiraatii Jalqabi",
        stopBtn: "Dhaabi",
        recite: "Qara'aa jira...",
        reciteNow: "Amma Dubbisi",
        aiReciting: "Mohisa AI dubbisaa jira...",
        download: "Download",
        save: "Store",
        delete: "Delete",
        finish: "Jazakumullah! Xumurameera.",
        recordingLabel: "Waraabbii Kee:",
        reciterLabel: "Qari'ii Filadhu"
      },
      en: {
        title: "MOHISA QURAN",
        learningMode: "Learning (AI First)",
        practiceMode: "Practice (User First)",
        startBtn: "Start Recitation",
        stopBtn: "Stop",
        recite: "Reciting...",
        reciteNow: "Recite Now",
        aiReciting: "Mohisa AI Reciting...",
        download: "Download",
        save: "Store",
        delete: "Delete",
        finish: "Jazakumullah! Finished.",
        recordingLabel: "Your Recording:",
        reciterLabel: "Select Reciter"
      }
    };
    return (base as any)[lang] || base.en;
  };
  const t = getT(language);

  useEffect(() => {
    fetch('https://api.alquran.cloud/v1/surah').then(r => r.json()).then(d => setSurahs(d.data));
  }, []);

  const startSession = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${selectedSurah}/editions/quran-simple,om.aburida`);
      const data = await res.json();
      const filtered = data.data[0].ayahs
        .filter((a: any) => a.numberInSurah >= startAyah && a.numberInSurah <= endAyah)
        .map((a: any) => ({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: a.text,
          translation: data.data[1].ayahs.find((tr: any) => tr.numberInSurah === a.numberInSurah).text,
          audio: `https://cdn.islamic.network/quran/audio/128/${selectedReciter}/${a.number}.mp3`
        }));

      setAyahs(filtered);
      setCurrentIdx(0);
      setTurn(mode === 'learning' ? 'ai' : 'user');
      setIsSessionActive(true);
    } catch (e) { alert("Error loading data."); }
    finally { setIsLoading(false); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks.current = [];
      mediaRecorder.current = new MediaRecorder(stream);
      mediaRecorder.current.ondataavailable = (e) => audioChunks.current.push(e.data);
      mediaRecorder.current.onstop = () => {
        const blob = new Blob(audioChunks.current, { type: 'audio/wav' });
        setRecordingBlob(blob);
      };
      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (e) { console.error(e); }
  };

  const stopRecordingAndNext = async () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      setIsRecording(false);
      // Analysis phase
      setIsAnalyzing(true);
    }
  };

  useEffect(() => {
    if (!isRecording && recordingBlob && isAnalyzing) {
      analyzeRecitation();
    }
  }, [isRecording, recordingBlob, isAnalyzing]);

  const analyzeRecitation = async () => {
    if (!recordingBlob || currentIdx === null) return;
    
    const targetAyah = ayahs[currentIdx];
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    try {
      const reader = new FileReader();
      reader.readAsDataURL(recordingBlob);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: {
            parts: [
              { inlineData: { data: base64Data, mimeType: 'audio/wav' } },
              { text: `Compare this Quran recitation audio with the target Arabic text: "${targetAyah.text}". 
                       Identify which words were mispronounced, skipped, or had tajweed errors. 
                       Return ONLY a JSON array of the 0-based indices of the incorrect words. 
                       Example: [0, 2, 5]. If all are correct, return [].` }
            ]
          },
          config: { responseMimeType: "application/json" }
        });

        const result = JSON.parse(response.text || '[]');
        setErrorIndices(result);
        setIsAnalyzing(false);

        if (result.length > 0) {
          // AI re-reads because there were errors
          setTimeout(() => playAi(true), 1000);
        } else {
          // Success! Move to next
          setRetryCount(0);
          setTimeout(moveToNext, 1000);
        }
      };
    } catch (e) {
      console.error("Analysis Error:", e);
      setIsAnalyzing(false);
      setErrorIndices([]);
      setTimeout(moveToNext, 1000);
    }
  };

  const moveToNext = () => {
    if (currentIdx === null) return;
    const nextIdx = currentIdx + 1;
    if (nextIdx >= ayahs.length) {
      alert(t.finish);
      setIsSessionActive(false);
      return;
    }
    setErrorIndices([]);
    setCurrentIdx(nextIdx);
    setTurn(mode === 'learning' ? 'ai' : 'user');
  };

  useEffect(() => {
    if (isSessionActive && turn === 'ai' && currentIdx !== null && !isAnalyzing) playAi();
  }, [turn, currentIdx, isSessionActive, isAnalyzing]);

  const playAi = async (isCorrection = false) => {
    const ay = ayahs[currentIdx!];
    setIsLoading(true);
    
    // If it's a correction, we might want to emphasize the wrong parts, 
    // but for now, we'll just re-read the whole ayah clearly.
    const audio = new Audio(ay.audio);
    audio.onended = () => { 
      setIsLoading(false); 
      if (isCorrection) {
        setTurn('user');
        setRetryCount(prev => prev + 1);
      } else {
        setTurn('user');
      }
    };
    
    audio.play().catch(async () => {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const res = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Recite this Quran verse clearly in Arabic: ${ay.text}` }] }],
            config: { responseModalities: [Modality.AUDIO], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } } }
        });
        const b64 = res.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (b64) {
            const ctx = new AudioContext({ sampleRate: 24000 });
            const buff = await decodeAudioData(decode(b64), ctx, 24000, 1);
            const src = ctx.createBufferSource();
            src.buffer = buff; src.connect(ctx.destination);
            src.onended = () => { 
              setIsLoading(false); 
              if (isCorrection) {
                setTurn('user');
                setRetryCount(prev => prev + 1);
              } else {
                setTurn('user');
              }
            };
            src.start();
        }
    });
  };

  return (
    <div className="p-4 space-y-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-start">
        <div className="text-left">
          <h2 className="text-4xl font-black text-green-600 tracking-tighter uppercase">{t.title}</h2>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">AI Recitation & Learning</p>
        </div>
      </div>

      {!isSessionActive ? (
        <div className="bg-white/90 p-10 rounded-[3rem] shadow-2xl space-y-6 animate-slide-up border border-green-50">
           <div className="flex bg-gray-100 p-1 rounded-2xl w-full border border-gray-200 mb-2">
              <button onClick={() => setMode('learning')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${mode === 'learning' ? 'bg-white shadow-md' : 'text-gray-400'}`}>{t.learningMode}</button>
              <button onClick={() => setMode('practice')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${mode === 'practice' ? 'bg-white shadow-md' : 'text-gray-400'}`}>{t.practiceMode}</button>
           </div>
           
           <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-gray-400 ml-2">{t.reciterLabel}</label>
                <select value={selectedReciter} onChange={e => setSelectedReciter(e.target.value)} className="w-full p-4 bg-gray-50 border-2 rounded-2xl font-bold appearance-none outline-none focus:border-green-500">
                   <option value="ar.alafasy">Mishary Rashid Alafasy</option>
                   <option value="ar.husary">Mahmoud Khalil Al-Husary</option>
                   <option value="ar.abdulbasitmurattal">Abdul Basit (Murattal)</option>
                   <option value="ar.minshawi">Mohamed Siddiq al-Minshawi</option>
                   <option value="ar.abdulsamad">Abdul Basit (Mujawwad)</option>
                   <option value="ar.shaatree">Abu Bakr al-Shatri</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-gray-400 ml-2">Suuraa Filadhu</label>
                <select value={selectedSurah} onChange={e => setSelectedSurah(Number(e.target.value))} className="w-full p-4 bg-gray-50 border-2 rounded-2xl font-bold appearance-none outline-none focus:border-green-500">
                   {surahs.map(s => <option key={s.number} value={s.number}>{s.number}. {s.name} ({s.englishName})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-gray-400 ml-2">Jalqaba</label>
                    <input type="number" value={startAyah} onChange={e => setStartAyah(Number(e.target.value))} className="w-full p-4 bg-gray-50 border-2 rounded-2xl outline-none focus:border-green-500" placeholder="Start" />
                 </div>
                 <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-gray-400 ml-2">Dhuma</label>
                    <input type="number" value={endAyah} onChange={e => setEndAyah(Number(e.target.value))} className="w-full p-4 bg-gray-50 border-2 rounded-2xl outline-none focus:border-green-500" placeholder="End" />
                 </div>
              </div>
           </div>
           <button onClick={startSession} className="aura-btn w-full h-16 shadow-green-500/20">
              <div className="aura-effect" style={{background: 'linear-gradient(to right, #10b981, #34d399)'}}></div>
              <div className="aura-content bg-green-600 text-white text-lg">{t.startBtn}</div>
           </button>
        </div>
      ) : (
        <div className="animate-fade-in flex flex-col items-center w-full h-[500px] md:h-[600px] space-y-4 md:space-y-6">
           {/* Fixed Header: Icons and Visualizer */}
           <div className="flex items-center justify-between w-full max-w-2xl px-2 md:px-4 flex-shrink-0">
              {/* User Icon */}
              <div className={`flex flex-col items-center gap-2 md:gap-3 transition-all duration-500 ${turn === 'user' ? 'scale-110 opacity-100' : 'opacity-40 grayscale scale-90'}`}>
                 <img src={user.photoURL} className="w-12 h-12 md:w-20 md:h-20 rounded-full border-2 md:border-4 border-green-500 shadow-2xl object-cover bg-white" alt="User" />
                 <span className="text-[8px] md:text-[10px] font-black uppercase text-green-600">You</span>
              </div>

              {/* Processing View / Visualizer */}
              <div className="flex-1 h-12 md:h-16 flex items-center justify-center px-2 md:px-4">
                {turn === 'ai' || isRecording ? (
                  <div className="flex items-center gap-1 md:gap-1.5">
                    {[1,2,3,4,5,6,7,8,9,10].map(i => (
                      <div 
                        key={i} 
                        className={`w-1 md:w-1.5 rounded-full animate-bounce ${turn === 'ai' ? 'bg-blue-500' : 'bg-red-500'}`} 
                        style={{
                          height: `${30 + Math.random() * 70}%`, 
                          animationDelay: `${i * 0.08}s`,
                          animationDuration: '0.5s'
                        }}
                      ></div>
                    ))}
                  </div>
                ) : (
                  <div className="w-full h-[1px] md:h-[2px] bg-gray-100 rounded-full relative">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 md:w-2 h-2 bg-gray-200 rounded-full"></div>
                  </div>
                )}
              </div>

              {/* Mohisa AI Icon */}
              <div className={`flex flex-col items-center gap-2 md:gap-3 transition-all duration-500 ${turn === 'ai' ? 'scale-110 opacity-100' : 'opacity-40 grayscale scale-90'}`}>
                 <div className="w-12 h-12 md:w-20 md:h-20 rounded-full border-2 md:border-4 border-blue-500 shadow-2xl flex items-center justify-center bg-gray-900 overflow-hidden">
                    <img src={ROBOT_AVATAR} className="w-full h-full object-cover" alt="Robot" />
                 </div>
                 <span className="text-[8px] md:text-[10px] font-black uppercase text-blue-600">Mohisa AI</span>
              </div>
           </div>

           {/* Scrollable Quran Text Area - Middle */}
           <div className="flex-1 w-full max-w-2xl bg-white p-6 md:p-10 rounded-[2.5rem] md:rounded-[3rem] border border-gray-100 shadow-2xl text-center relative group overflow-y-auto no-scrollbar scroll-smooth">
              <div className="sticky top-0 z-10 w-full">
                <div className="absolute -top-6 left-0 w-full h-1 bg-gradient-to-r from-green-400 to-blue-400 opacity-30"></div>
                <div className="text-[8px] md:text-[9px] font-black text-gray-300 uppercase tracking-[0.2em] mb-2 md:mb-4">Ayah {ayahs[currentIdx!]?.numberInSurah}</div>
              </div>
              <div className="py-2 md:py-4">
                <div className="flex flex-wrap justify-center gap-x-2 md:gap-x-4 dir-rtl mb-4 md:mb-6">
                  {ayahs[currentIdx!]?.text.split(' ').map((word, i) => (
                    <span 
                      key={i} 
                      className={`text-2xl md:text-4xl font-arabic leading-relaxed transition-all duration-300 ${errorIndices.includes(i) ? 'text-red-600 border-b-4 border-red-600' : 'text-gray-900'}`}
                    >
                      {word}
                    </span>
                  ))}
                </div>
                <p className="text-[11px] md:text-sm text-gray-500 italic font-medium leading-relaxed px-2 md:px-4">"{ayahs[currentIdx!]?.translation}"</p>
              </div>
           </div>

           {/* Fixed Footer: Controls */}
           <div className="flex flex-col items-center space-y-2 md:space-y-4 flex-shrink-0 pb-2 md:pb-4">
              {turn === 'user' && (
                <button 
                  onMouseDown={startRecording} onMouseUp={stopRecordingAndNext} onTouchStart={startRecording} onTouchEnd={stopRecordingAndNext}
                  className={`w-16 h-16 md:w-24 md:h-24 rounded-full shadow-2xl flex items-center justify-center text-2xl md:text-3xl transition-all ${isRecording ? 'bg-red-500 animate-pulse scale-110' : 'bg-green-600 text-white hover:scale-105 active:scale-95'}`}
                >
                   {isRecording ? "⏺️" : "🎙️"}
                </button>
              )}
              <p className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-gray-400">
                {isAnalyzing ? "Xiinxalaa jira..." : (turn === 'user' ? (isRecording ? t.recite : t.reciteNow) : t.aiReciting)}
              </p>
              <button onClick={() => setIsSessionActive(false)} className="text-[8px] md:text-[10px] font-black text-red-500 uppercase tracking-[0.3em] hover:underline">{t.stopBtn}</button>
           </div>
        </div>
      )}

      {recordingBlob && (
        <div className="bg-gray-900 text-white p-8 rounded-[3rem] border-4 border-green-600 animate-slide-up shadow-2xl">
           <h3 className="text-xs font-black uppercase tracking-widest text-green-400 mb-4">{t.recordingLabel}</h3>
           <audio src={URL.createObjectURL(recordingBlob)} controls className="w-full filter invert mb-6" />
           <div className="grid grid-cols-3 gap-3">
              <a href={URL.createObjectURL(recordingBlob)} download="recitation.wav" className="flex flex-col items-center p-4 bg-white/10 rounded-2xl hover:bg-white/20 transition-all">
                 <span className="text-xl">📥</span>
                 <span className="text-[9px] font-black uppercase mt-1">{t.download}</span>
              </a>
              <button onClick={() => { alert("Stored to Mohisa Store!"); setRecordingBlob(null); }} className="flex flex-col items-center p-4 bg-white/10 rounded-2xl hover:bg-white/20 transition-all">
                 <span className="text-xl">☁️</span>
                 <span className="text-[9px] font-black uppercase mt-1">{t.save}</span>
              </button>
              <button onClick={() => setRecordingBlob(null)} className="flex flex-col items-center p-4 bg-red-600/20 text-red-400 rounded-2xl hover:bg-red-600/30 transition-all">
                 <span className="text-xl">🗑️</span>
                 <span className="text-[9px] font-black uppercase mt-1">{t.delete}</span>
              </button>
           </div>
        </div>
      )}
    </div>
  );
};

export default QuranSection;
