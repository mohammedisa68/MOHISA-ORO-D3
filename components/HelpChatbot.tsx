
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Language } from '../types';
import { decode } from '../utils/audioUtils';

interface HelpChatbotProps {
  language: Language;
  position?: 'top' | 'bottom';
}

const HelpChatbot: React.FC<HelpChatbotProps> = ({ language, position = 'bottom' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getT = (lang: Language) => {
    const base = {
      om: {
        title: "GARGAARSA",
        placeholder: "Maal si gargaaru?",
        send: "Ergi",
        welcome: "MOHISA AI Gargaarsatti nagaan dhuftan! Sagalee kootti fayyadamuu dandeessu.",
      },
      en: {
        title: "SUPPORT",
        placeholder: "Ask anything...",
        send: "Send",
        welcome: "Welcome to MOHISA Support! I can speak to you.",
      }
    };
    return (base as any)[lang] || base.en;
  };
  const t = getT(language);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const speakText = async (text: string) => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } }
        }
      });
      const b64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (b64) {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const bytes = decode(b64);
        const dataInt16 = new Int16Array(bytes.buffer);
        const buffer = audioCtx.createBuffer(1, dataInt16.length, 24000);
        const channelData = buffer.getChannelData(0);
        for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.start();
      }
    } catch (e) { console.error("TTS Error", e); }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `You are a helpful support bot for the MOHISA ORO AI app. Answer briefly in ${language === 'om' ? 'Afaan Oromo' : 'English'}. The user says: "${userMsg}"`,
      });
      const reply = response.text || "Error.";
      setMessages(prev => [...prev, { role: 'model', text: reply }]);
      speakText(reply);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "AI Connection Error." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center h-full">
      {isOpen && (
        <div className={`absolute ${position === 'top' ? 'top-16' : 'bottom-20'} left-0 w-72 md:w-84 h-[450px] bg-black/95 backdrop-blur-3xl rounded-[2.5rem] shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/10 flex flex-col overflow-hidden animate-slide-up z-[200]`}>
          <div className="bg-gradient-to-r from-pink-600/80 to-purple-600/80 p-5 flex justify-between items-center text-white border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
              <h3 className="font-black text-xs tracking-widest uppercase">{t.title}</h3>
            </div>
            <button onClick={() => setIsOpen(false)} className="hover:scale-125 transition-transform font-bold opacity-50 hover:opacity-100">✕</button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-transparent text-[11px]">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                <div className="text-4xl animate-bounce">🤖</div>
                <p className="text-gray-400 italic font-medium px-4">{t.welcome}</p>
              </div>
            )}
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-4 rounded-2xl shadow-lg relative ${msg.role === 'user' ? 'bg-gradient-to-br from-pink-600 to-purple-700 text-white font-bold' : 'bg-white/5 border border-white/10 text-gray-200 font-medium'}`}>
                  {msg.text}
                  {msg.role === 'model' && (
                    <button onClick={() => speakText(msg.text)} className="absolute -right-8 top-1 p-1.5 bg-white/10 rounded-full shadow-md text-pink-400 hover:scale-110 active:scale-90 border border-white/5 backdrop-blur-sm">🔊</button>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-white/5 border-t border-white/10 flex gap-2 items-center">
            <input 
              value={input} 
              onChange={(e) => setInput(e.target.value)} 
              onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
              placeholder={t.placeholder} 
              className="flex-1 bg-white/5 border border-white/10 rounded-full px-5 py-3 text-xs font-bold outline-none focus:bg-white/10 focus:border-pink-500/50 text-white transition-all placeholder:text-gray-600" 
            />
            <button 
              onClick={handleSend} 
              disabled={!input || isLoading} 
              className="bg-pink-600 text-white p-3 rounded-full hover:bg-pink-500 disabled:opacity-30 transition-all shadow-lg active:scale-90"
            >
              <span className="text-sm">➤</span>
            </button>
          </div>
        </div>
      )}

      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className={`w-12 h-12 rounded-full shadow-2xl flex items-center justify-center text-white transition-all ring-1 ring-white/20 active:scale-90 ${isOpen ? 'bg-red-500/80' : 'bg-white/10 backdrop-blur-md hover:bg-white/20'}`}
      >
        {isOpen ? <span className="text-lg">✕</span> : <span className="text-xl animate-pulse">💬</span>}
      </button>
    </div>
  );
};

export default HelpChatbot;
