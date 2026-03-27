
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { Language } from '../types';
import { decodeAudioData, encode, createWavBlob } from '../utils/audioUtils';

interface LiveSectionProps {
  language: Language;
}

type LiveVoice = 'Kore' | 'Fenrir' | 'Puck' | 'Charon' | 'Zephyr';

const LiveSection: React.FC<LiveSectionProps> = ({ language }) => {
  const [mode, setMode] = useState<'chat' | 'interpret'>('chat');
  const [isConnected, setIsConnected] = useState(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  
  // Lang Config
  const [user1Lang, setUser1Lang] = useState<Language>(language);
  const [user2Lang, setUser2Lang] = useState<Language>('en');
  const [aiVoice, setAiVoice] = useState<LiveVoice>('Kore'); 
  
  // Recording
  const [sessionBlob, setSessionBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const inputAudioContext = useRef<AudioContext | null>(null);
  const outputAudioContext = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const aiSpeakingTimeout = useRef<NodeJS.Timeout | null>(null);

  const langNames: Record<Language, string> = {
    om: "Afaan Oromoo",
    en: "English",
    am: "Amharic",
    ar: "Arabic",
    tr: "Turkish",
    ti: "Tigrinya",
    so: "Somali"
  };

  const getT = (lang: Language) => {
    const base = {
      om: {
        title: "LIVE CONVERSATION",
        modeChat: "Chat AI",
        modeInterpret: "Hiikkaa Nama Lamaa",
        start: "Woliin Dubbachuu Jalqabi",
        stop: "Dhaabi",
        user1: "Dubbataa 1:",
        user2: "Dubbataa 2:",
        voice: "Gosa Sagalee AI:",
        female: "Dubartii",
        male: "Dhiira",
        recording: "Dubbii hunda waraabaa jira...",
        download: "Waraabbii Session Buufadhu",
        connected: "Hidhameera",
        disconnected: "Addaan Citeera",
        descInterpret: "Nama lama afaan adda addaa dubbataniif hiikkaa kallattii raawwata."
      },
      en: {
        title: "LIVE CONVERSATION",
        modeChat: "Chat with AI",
        modeInterpret: "Dual Speaker Interpreter",
        start: "Start Talking",
        stop: "Stop",
        user1: "Speaker 1 Lang:",
        user2: "Speaker 2 Lang:",
        voice: "AI Voice Gender:",
        female: "Female",
        male: "Male",
        recording: "Recording all communications...",
        download: "Download Full Session",
        connected: "Connected",
        disconnected: "Disconnected",
        descInterpret: "Acts as a bridge between two people speaking different languages."
      }
    };
    return (base as any)[lang] || base.en;
  };

  const t = getT(language);

  const startSession = async () => {
    setSessionBlob(null);
    recordedChunksRef.current = [];
    
    inputAudioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    outputAudioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    let nextStartTime = 0;
    const outputNode = outputAudioContext.current.createGain();
    outputNode.connect(outputAudioContext.current.destination);

    // Mixed stream for recording
    const mixedDest = outputAudioContext.current.createMediaStreamDestination();
    outputNode.connect(mixedDest);

    let systemInstruction = "";
    if (mode === 'interpret') {
      systemInstruction = `You are a professional real-time interpreter. 
      Speaker 1 is speaking ${langNames[user1Lang]}. 
      Speaker 2 is speaking ${langNames[user2Lang]}. 
      When Speaker 1 talks, translate their message to ${langNames[user2Lang]}. 
      When Speaker 2 talks, translate their message to ${langNames[user1Lang]}. 
      Keep it accurate and use a ${aiVoice === 'Kore' ? 'female' : 'male'} professional tone.`;
    } else {
      systemInstruction = `You are MOHISA AI. Respond to the user in ${langNames[user1Lang]}. Your voice gender is ${aiVoice === 'Kore' ? 'female' : 'male'}.`;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // Add mic to mixed stream
        const micSourceForMixed = outputAudioContext.current.createMediaStreamSource(stream);
        micSourceForMixed.connect(mixedDest);

        // Start MediaRecorder on mixed stream
        const recorder = new MediaRecorder(mixedDest.stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) recordedChunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
            const blob = new Blob(recordedChunksRef.current, { type: 'audio/wav' });
            setSessionBlob(blob);
        };
        recorder.start(1000);

        const sessionPromise = ai.live.connect({
            model: 'gemini-3.1-flash-live-preview',
            callbacks: {
                onopen: () => {
                    setIsConnected(true);
                    const source = inputAudioContext.current!.createMediaStreamSource(stream);
                    const analyser = inputAudioContext.current!.createAnalyser();
                    analyser.fftSize = 256;
                    const dataArray = new Uint8Array(analyser.frequencyBinCount);
                    
                    const checkUserSpeech = () => {
                        if (inputAudioContext.current?.state === 'closed') return;
                        analyser.getByteFrequencyData(dataArray);
                        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
                        setIsUserSpeaking(average > 30);
                        requestAnimationFrame(checkUserSpeech);
                    };
                    checkUserSpeech();

                    const scriptProcessor = inputAudioContext.current!.createScriptProcessor(4096, 1, 1);
                    scriptProcessor.onaudioprocess = (e) => {
                        const inputData = e.inputBuffer.getChannelData(0);
                        const int16 = new Int16Array(inputData.length);
                        for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
                        const bytes = new Uint8Array(int16.buffer);
                        sessionPromise.then(session => {
                            sessionRef.current = session;
                            session.sendRealtimeInput({ media: { mimeType: 'audio/pcm;rate=16000', data: encode(bytes) } });
                        });
                    };
                    source.connect(analyser);
                    analyser.connect(scriptProcessor);
                    scriptProcessor.connect(inputAudioContext.current!.destination);
                },
                onmessage: async (msg: LiveServerMessage) => {
                    const b64 = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (b64 && outputAudioContext.current) {
                        setIsAiSpeaking(true);
                        if (aiSpeakingTimeout.current) clearTimeout(aiSpeakingTimeout.current);
                        
                        const binary = atob(b64);
                        const bytes = new Uint8Array(binary.length);
                        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                        const audioBuffer = await decodeAudioData(bytes, outputAudioContext.current, 24000, 1);
                        const source = outputAudioContext.current.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(outputNode);
                        nextStartTime = Math.max(nextStartTime, outputAudioContext.current.currentTime);
                        source.start(nextStartTime);
                        
                        const durationMs = audioBuffer.duration * 1000;
                        aiSpeakingTimeout.current = setTimeout(() => {
                            setIsAiSpeaking(false);
                        }, durationMs + 500);

                        nextStartTime += audioBuffer.duration;
                    }
                },
                onclose: () => {
                    setIsConnected(false);
                    mediaRecorderRef.current?.stop();
                },
                onerror: () => {
                    setIsConnected(false);
                    mediaRecorderRef.current?.stop();
                }
            },
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: aiVoice } } },
                systemInstruction,
            }
        });
    } catch (err) { alert("Mic access denied."); }
  };

  const downloadSession = () => {
    if (!sessionBlob) return;
    const url = URL.createObjectURL(sessionBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mohisa_live_session_${Date.now()}.wav`;
    a.click();
  };

  const deleteSession = () => {
    setSessionBlob(null);
    recordedChunksRef.current = [];
  };

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
        <div className="flex justify-between items-center">
            <h2 className="text-lg md:text-xl font-black text-gray-800 uppercase">📡 {t.title}</h2>
            <div className={`px-3 py-1 md:px-4 md:py-1.5 rounded-full text-[8px] md:text-[10px] font-black uppercase tracking-widest ${isConnected ? 'bg-green-100 text-green-700 animate-pulse' : 'bg-gray-100 text-gray-500'}`}>
                {isConnected ? t.connected : t.disconnected}
            </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex p-1 bg-gray-100 rounded-2xl">
            <button onClick={() => setMode('chat')} className={`flex-1 py-2.5 md:py-3 text-[10px] md:text-xs font-black rounded-xl transition-all ${mode === 'chat' ? 'bg-white text-black shadow-sm' : 'text-gray-400'}`}>{t.modeChat}</button>
            <button onClick={() => setMode('interpret')} className={`flex-1 py-2.5 md:py-3 text-[10px] md:text-xs font-black rounded-xl transition-all ${mode === 'interpret' ? 'bg-white text-black shadow-sm' : 'text-gray-400'}`}>{t.modeInterpret}</button>
        </div>

        {/* Configuration */}
        {!isConnected && (
            <div className="bg-gray-50 p-4 md:p-5 rounded-2xl md:rounded-3xl space-y-3 md:space-y-4 border border-gray-100">
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                    <div className="space-y-1">
                        <label className="text-[8px] md:text-[10px] font-black uppercase text-gray-400">{t.user1}</label>
                        <select value={user1Lang} onChange={(e) => setUser1Lang(e.target.value as any)} className="w-full p-2.5 md:p-3 rounded-xl border text-[10px] md:text-xs font-bold bg-white">
                            {Object.entries(langNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                    </div>
                    {mode === 'interpret' && (
                        <div className="space-y-1">
                            <label className="text-[8px] md:text-[10px] font-black uppercase text-gray-400">{t.user2}</label>
                            <select value={user2Lang} onChange={(e) => setUser2Lang(e.target.value as any)} className="w-full p-2.5 md:p-3 rounded-xl border text-[10px] md:text-xs font-bold bg-white">
                                {Object.entries(langNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                        </div>
                    )}
                </div>

                <div className="space-y-2">
                    <label className="text-[8px] md:text-[10px] font-black uppercase text-gray-400">{t.voice}</label>
                    <div className="flex gap-2">
                        <button onClick={() => setAiVoice('Kore')} className={`flex-1 py-2.5 md:py-3 rounded-xl text-[10px] md:text-xs font-bold border transition-all ${aiVoice === 'Kore' ? 'bg-pink-600 text-white border-pink-600 shadow-md' : 'bg-white text-gray-600 border-gray-200'}`}>👩 {t.female}</button>
                        <button onClick={() => setAiVoice('Fenrir')} className={`flex-1 py-2.5 md:py-3 rounded-xl text-[10px] md:text-xs font-bold border transition-all ${aiVoice === 'Fenrir' ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-gray-600 border-gray-200'}`}>👨 {t.male}</button>
                    </div>
                </div>
            </div>
        )}

        <div className="h-40 md:h-48 bg-gray-900 rounded-[2rem] md:rounded-[2.5rem] flex flex-col items-center justify-center relative overflow-hidden border-2 md:border-4 border-white shadow-2xl">
            {isConnected && (
                <div className="absolute inset-0 flex items-center justify-around px-8">
                    {/* Speaker 1 (User) */}
                    <div className="flex flex-col items-center gap-2">
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl transition-all duration-300 ${isUserSpeaking ? 'bg-green-500 scale-110 shadow-[0_0_20px_rgba(34,197,94,0.6)]' : 'bg-gray-700 opacity-50'}`}>
                            {isUserSpeaking ? '🎙️' : '👂'}
                        </div>
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">{mode === 'interpret' ? 'User 1' : 'You'}</span>
                    </div>

                    {/* Visualizer in middle */}
                    <div className="flex gap-1 md:gap-1.5 items-end h-12 md:h-16">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                            <div key={i} className={`w-1.5 md:w-2 rounded-full animate-bounce ${isAiSpeaking ? 'bg-blue-400' : (isUserSpeaking ? 'bg-green-400' : 'bg-gray-600')}`} 
                                style={{ height: `${20 + Math.random() * 80}%`, animationDelay: `${i * 0.05}s` }}></div>
                        ))}
                    </div>

                    {/* Speaker 2 (AI or User 2) */}
                    <div className="flex flex-col items-center gap-2">
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl transition-all duration-300 ${isAiSpeaking ? 'bg-blue-500 scale-110 shadow-[0_0_20px_rgba(59,130,246,0.6)]' : 'bg-gray-700 opacity-50'}`}>
                            {isAiSpeaking ? '🗣️' : '👂'}
                        </div>
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">{mode === 'interpret' ? 'User 2' : 'Mohisa AI'}</span>
                    </div>
                </div>
            )}
            {!isConnected && (
                <div className="text-5xl md:text-6xl filter grayscale opacity-20">🗣️</div>
            )}
            <p className="absolute bottom-3 md:bottom-4 text-[8px] md:text-[10px] text-white/50 font-black tracking-[0.15em] md:tracking-[0.2em] uppercase text-center px-4">
                {isConnected ? t.recording : (mode === 'interpret' ? t.descInterpret : "Ready for live chat")}
            </p>
        </div>

        <div className="flex flex-col gap-2 md:gap-3">
            {!isConnected ? (
                <button onClick={startSession} className="w-full bg-black text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-base md:text-lg hover:bg-gray-800 transition-all shadow-xl uppercase tracking-widest active:scale-95">
                    {t.start}
                </button>
            ) : (
                <button onClick={() => { 
                    sessionRef.current?.close(); 
                    setIsConnected(false); 
                    mediaRecorderRef.current?.stop();
                    inputAudioContext.current?.close();
                    outputAudioContext.current?.close();
                }} className="w-full bg-red-600 text-white py-4 md:py-5 rounded-xl md:rounded-2xl font-black text-base md:text-lg animate-pulse shadow-xl uppercase tracking-widest">
                    {t.stop}
                </button>
            )}

            {sessionBlob && !isConnected && (
                <div className="flex gap-2">
                    <button onClick={downloadSession} className="flex-1 bg-blue-50 text-blue-700 py-3 md:py-4 rounded-xl md:rounded-2xl font-black border-2 border-blue-100 flex items-center justify-center gap-2 transition-all hover:bg-blue-100 text-xs md:text-sm">
                        💾 {t.download}
                    </button>
                    <button onClick={deleteSession} className="px-4 bg-red-50 text-red-600 py-3 md:py-4 rounded-xl md:rounded-2xl font-black border-2 border-red-100 flex items-center justify-center transition-all hover:bg-red-100">
                        🗑️
                    </button>
                </div>
            )}
        </div>
    </div>
  );
};

export default LiveSection;
