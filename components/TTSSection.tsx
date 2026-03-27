
import React, { useState, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Language } from '../types';
import { createWavBlob, decode } from '../utils/audioUtils';

interface TTSSectionProps {
  language: Language;
}

type VoiceType = 'female' | 'puck' | 'charon' | 'fenrir';
type MoodType = 'neutral' | 'cheerful' | 'serious' | 'storyteller';

const TTSSection: React.FC<TTSSectionProps> = ({ language }) => {
  const [activeSubTab, setActiveSubTab] = useState<'tts' | 'stt'>('tts');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcription, setTranscription] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const [selectedVoice, setSelectedVoice] = useState<VoiceType>(() => {
    return (localStorage.getItem('mohisa_voice') as VoiceType) || 'female';
  });

  const [selectedMood, setSelectedMood] = useState<MoodType>(() => {
    return (localStorage.getItem('mohisa_mood') as MoodType) || 'neutral';
  });

  const getT = (lang: Language) => {
    const base = {
      om: {
        ttsTitle: "Barreeffama gara Sagalee (TTS)",
        sttTitle: "Sagalee gara Barreeffama (STT)",
        placeholder: "Barreeffama Afaan Oromoo asitti galchi...",
        convert: "Sagaleetti Jijjiiri",
        download: "Sagalee Buufadhu",
        share: "Hirmaadhu (Share)",
        voiceSelect: "Sagalee Filadhu:",
        moodSelect: "Haala Dubbii (Mood):",
        female: "Dubara (Kore)",
        puck: "Dhiira 1 (Puck)",
        charon: "Dhiira 2 (Charon)",
        fenrir: "Dhiira 3 (Fenrir)",
        neutral: "Idilee",
        cheerful: "Gammachuu",
        serious: "Cimsitu",
        storyteller: "Sheekkoo",
        converting: "Jijjiiraa jira...",
        success: "Sagaleen uumameera!",
        recordStart: "Waraabuu Jalqabi",
        recordStop: "Waraabuu Dhaabi",
        transcribing: "Barreeffamatti jijjiiraa jira...",
        transcriptionResult: "Bu'aa Barreeffamaa:",
        noAudio: "Sagaleen hin argamne."
      },
      en: {
        ttsTitle: "Text to Speech (TTS)",
        sttTitle: "Speech to Text (STT)",
        placeholder: "Enter Afaan Oromo text here...",
        convert: "Convert to Speech",
        download: "Download Voice",
        share: "Share",
        voiceSelect: "Select Voice:",
        moodSelect: "Speech Mood:",
        female: "Female (Kore)",
        puck: "Male 1 (Puck)",
        charon: "Male 2 (Charon)",
        fenrir: "Male 3 (Fenrir)",
        neutral: "Neutral",
        cheerful: "Cheerful",
        serious: "Serious",
        storyteller: "Storyteller",
        converting: "Converting...",
        success: "Voice generated successfully!",
        recordStart: "Start Recording",
        recordStop: "Stop Recording",
        transcribing: "Transcribing...",
        transcriptionResult: "Transcription Result:",
        noAudio: "No audio recorded."
      }
    };
    return (base as any)[lang] || base.en;
  };
  
  const t = getT(language);

  const saveVoicePreference = (voice: VoiceType) => {
    setSelectedVoice(voice);
    localStorage.setItem('mohisa_voice', voice);
  };

  const saveMoodPreference = (mood: MoodType) => {
    setSelectedMood(mood);
    localStorage.setItem('mohisa_mood', mood);
  };

  const handleTTS = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setAudioUrl(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const voiceNameMap: Record<VoiceType, string> = {
        female: 'Kore',
        puck: 'Puck',
        charon: 'Charon',
        fenrir: 'Fenrir'
      };
      
      const voiceName = voiceNameMap[selectedVoice];
      
      const moodPrompts = {
        neutral: "Speak this naturally in Afaan Oromo: ",
        cheerful: "Say this cheerfully and with high energy in Afaan Oromo: ",
        serious: "Say this with a serious, professional, and authoritative tone in Afaan Oromo: ",
        storyteller: "Say this like a professional storyteller in Afaan Oromo, with dramatic pauses and natural intonation: "
      };

      const genderContext = selectedVoice === 'female' ? "female speaker" : "male speaker";
      const prompt = `As an Afaan Oromo ${genderContext}, ${moodPrompts[selectedMood]}${text}`;
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audioBytes = decode(base64Audio);
        const wavBlob = createWavBlob(audioBytes, 24000);
        const url = URL.createObjectURL(wavBlob);
        setAudioUrl(url);
      }
    } catch (error) {
      console.error("TTS Error:", error);
      alert("Error generating speech. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        handleSTT(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Recording Error:", err);
      alert("Microphone access denied.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSTT = async (audioBlob: Blob) => {
    setLoading(true);
    setTranscription('');

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: "audio/webm",
                    data: base64Data
                  }
                },
                { text: "Please transcribe this Afaan Oromo audio accurately." }
              ]
            }
          ]
        });

        setTranscription(response.text || "Transcription failed.");
      };
    } catch (error) {
      console.error("STT Error:", error);
      alert("Error transcribing audio.");
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!audioUrl) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'MOHISA ORO AI Voice',
          text: 'Listen to this Afaan Oromo AI voice generation.',
          url: window.location.href
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert("Link copied to clipboard!");
      }
    } catch (e) { console.error(e); }
  };

  return (
    <div className="space-y-4 md:space-y-6 p-2 md:p-4">
      {/* TABS SELECTOR */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-2xl md:rounded-3xl">
        <button 
          onClick={() => setActiveSubTab('tts')}
          className={`flex-1 py-3 md:py-4 rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all ${activeSubTab === 'tts' ? 'bg-white text-black shadow-lg' : 'text-gray-400 hover:text-gray-600'}`}
        >
          ✍️ {t.ttsTitle}
        </button>
        <button 
          onClick={() => setActiveSubTab('stt')}
          className={`flex-1 py-3 md:py-4 rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all ${activeSubTab === 'stt' ? 'bg-white text-black shadow-lg' : 'text-gray-400 hover:text-gray-600'}`}
        >
          🎙️ {t.sttTitle}
        </button>
      </div>

      {activeSubTab === 'tts' ? (
        <div className="space-y-4 md:space-y-6">
          {/* VOICE & MOOD SELECTION */}
          <div className="bg-black text-white p-4 md:p-6 rounded-[2rem] md:rounded-[2.5rem] shadow-2xl border-2 md:border-4 border-red-600 relative overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-[10px] md:text-xs font-black uppercase tracking-widest text-red-500 mb-4">{t.voiceSelect}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(['female', 'puck', 'charon', 'fenrir'] as VoiceType[]).map((voice) => (
                    <button 
                      key={voice}
                      onClick={() => saveVoicePreference(voice)}
                      className={`py-3 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all border-2 ${selectedVoice === voice ? 'bg-white text-black border-white shadow-lg' : 'bg-black text-white border-white/10 hover:border-white/30'}`}
                    >
                      {voice === 'female' ? '👩' : '👨'} {t[voice]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-[10px] md:text-xs font-black uppercase tracking-widest text-red-500 mb-4">{t.moodSelect}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(['neutral', 'cheerful', 'serious', 'storyteller'] as MoodType[]).map((mood) => (
                    <button 
                      key={mood}
                      onClick={() => saveMoodPreference(mood)}
                      className={`py-2 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all border ${selectedMood === mood ? 'bg-red-600 text-white border-red-600' : 'bg-white/5 text-gray-400 border-white/10 hover:border-white/30'}`}
                    >
                      {t[mood]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* TTS INPUT */}
          <div className="bg-white p-4 md:p-6 rounded-[2rem] md:rounded-[2.5rem] shadow-2xl border-2 border-gray-100">
            <textarea
              className="w-full h-32 md:h-40 p-4 md:p-6 bg-gray-50 border-2 border-gray-100 rounded-2xl md:rounded-3xl focus:border-red-600 focus:outline-none resize-none mb-4 md:mb-6 text-base md:text-lg font-medium shadow-inner transition-colors placeholder:text-gray-300"
              placeholder={t.placeholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            
            <button 
              onClick={handleTTS} 
              disabled={loading || !text} 
              className={`aura-btn w-full h-14 md:h-16 group ${loading ? 'opacity-50' : ''}`}
            >
                <div className="aura-effect"></div>
                <div className="aura-content text-base md:text-lg font-black uppercase tracking-widest flex items-center gap-2 md:gap-3">
                  {loading ? (
                    <div className="w-4 h-4 md:w-5 md:h-5 border-2 md:border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : '✨'}
                  {loading ? t.converting : t.convert}
                </div>
            </button>

            {audioUrl && (
              <div className="bg-black p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border-2 md:border-4 border-red-600 mt-6 md:mt-8 animate-slide-up shadow-2xl">
                <audio controls src={audioUrl} className="w-full mb-6 md:mb-8 filter invert" />
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <a href={audioUrl} download="mohisa-oro-voice.wav" className="bg-white text-black flex flex-col items-center justify-center gap-1 md:gap-2 font-black py-4 md:py-5 rounded-2xl md:rounded-3xl shadow-xl hover:scale-105 active:scale-95 transition-all border-b-4 border-gray-300">
                    <span className="text-xl md:text-2xl">⬇️</span>
                    <span className="text-[8px] md:text-[10px] uppercase tracking-widest">{t.download}</span>
                  </a>
                  <button onClick={handleShare} className="bg-red-600 text-white flex flex-col items-center justify-center gap-1 md:gap-2 font-black py-4 md:py-5 rounded-2xl md:rounded-3xl shadow-xl hover:scale-105 active:scale-95 transition-all border-b-4 border-red-800">
                    <span className="text-xl md:text-2xl">🔗</span>
                    <span className="text-[8px] md:text-[10px] uppercase tracking-widest">{t.share}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white p-4 md:p-6 rounded-[2rem] md:rounded-[2.5rem] shadow-2xl border-2 border-gray-100">
          <div className="flex flex-col items-center justify-center py-10 md:py-16 space-y-6 md:space-y-8">
            <div className={`w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center text-4xl md:text-5xl transition-all ${isRecording ? 'bg-red-600 text-white animate-pulse scale-110' : 'bg-gray-100 text-gray-400'}`}>
              🎙️
            </div>
            
            <button 
              onClick={isRecording ? stopRecording : startRecording}
              className={`px-10 py-4 md:px-12 md:py-5 rounded-full font-black uppercase tracking-widest transition-all shadow-xl ${isRecording ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-black text-white hover:bg-gray-800'}`}
            >
              {isRecording ? t.recordStop : t.recordStart}
            </button>

            {loading && (
              <div className="flex items-center gap-3 text-red-600 font-black uppercase tracking-widest animate-pulse">
                <div className="w-5 h-5 border-3 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                {t.transcribing}
              </div>
            )}

            {transcription && (
              <div className="w-full bg-gray-50 p-6 md:p-8 rounded-[2rem] border-2 border-gray-100 mt-6">
                <h4 className="text-[10px] md:text-xs font-black text-gray-400 uppercase tracking-widest mb-4">{t.transcriptionResult}</h4>
                <p className="text-lg md:text-xl font-bold text-black leading-relaxed">{transcription}</p>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(transcription);
                    alert("Copied!");
                  }}
                  className="mt-6 text-[10px] font-black uppercase tracking-widest text-red-600 hover:underline"
                >
                  📋 Copy Text
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TTSSection;
