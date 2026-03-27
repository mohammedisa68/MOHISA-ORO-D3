import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Language } from '../types';
import { createWavBlob, decode } from '../utils/audioUtils';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, Search, Volume2, Sparkles, X, RefreshCw } from 'lucide-react';

interface VisionAISectionProps {
  language: Language;
}

const VisionAISection: React.FC<VisionAISectionProps> = ({ language }) => {
  const [image, setImage] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const t = {
    om: {
      title: "VISION AI ASSISTANT",
      upload: "Suuraa Ol-kaasi",
      camera: "Kaameeraa",
      placeholder: "Barreeffama suuraa irra jiru hiikuuf ykn gaaffii deebisuuf asitti barreessi...",
      ask: "Xinxali & Deebisi",
      processing: "Xinxalaa jira...",
      result: "Bu'aa Xinxalaa & Furmaata:",
      error: "Dogoggorri uumameera. Maaloo irra deebi'ii yaali.",
      noImage: "Maaloo suuraa filadhu ykn kaasi.",
      voiceResponse: "Deebii Sagalee",
      speak: "Sagalee dhaan dhagahi",
      speaking: "Sagalee uumaa jira...",
      capture: "Suuraa Kaasi",
      close: "Cufi",
      solving: "Gaaffii kee furamaa jira...",
    },
    en: {
      title: "VISION AI ASSISTANT",
      upload: "Upload Image",
      camera: "Camera",
      placeholder: "Type a question or ask to solve what's in the image...",
      ask: "Analyze & Solve",
      processing: "Analyzing...",
      result: "Analysis & Solution:",
      error: "An error occurred. Please try again.",
      noImage: "Please select or capture an image.",
      voiceResponse: "Voice Response",
      speak: "Listen to Voice",
      speaking: "Generating audio...",
      capture: "Capture Photo",
      close: "Close",
      solving: "Solving your request...",
    }
  }[language] || {
    title: "VISION AI ASSISTANT",
    upload: "Upload Image",
    camera: "Camera",
    placeholder: "Type a question or ask to solve what's in the image...",
    ask: "Analyze & Solve",
    processing: "Analyzing...",
    result: "Analysis & Solution:",
    error: "An error occurred. Please try again.",
    noImage: "Please select or capture an image.",
    voiceResponse: "Voice Response",
    speak: "Listen to Voice",
    speaking: "Generating audio...",
    capture: "Capture Photo",
    close: "Close",
    solving: "Solving your request...",
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setIsCameraOpen(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    setIsCameraOpen(true);
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      setCameraError("Camera access denied or not available.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setImage(dataUrl);
        stopCamera();
      }
    }
  };

  const handleAskAI = async () => {
    if (!image) {
      alert(t.noImage);
      return;
    }
    setLoading(true);
    setResponse('');
    setAudioUrl(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // 1. Vision Analysis & Solving
      const visionResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: image.split(',')[1]
                }
              },
              { 
                text: `You are MOHISA ORO AI, an expert Afaan Oromo assistant. 
                Analyze this image carefully. 
                1. If there is text, read it accurately.
                2. If there is a problem (math, logic, question, or task) shown in the image, solve it step-by-step.
                3. Provide the final answer and clear reasoning.
                4. Respond entirely in Afaan Oromo.
                
                User's specific request/context: "${question || 'Analyze and solve what is in this image.'}"` 
              }
            ]
          }
        ]
      });

      const aiText = visionResponse.text || "Deebii argachuu hin dandeenye.";
      setResponse(aiText);

    } catch (error) {
      console.error("Vision AI Error:", error);
      alert(t.error);
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = async () => {
    if (!response || audioUrl || ttsLoading) return;
    
    setTtsLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const ttsResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: response }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }
            }
          }
        }
      });

      const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audioBlob = createWavBlob(decode(base64Audio), 24000);
        setAudioUrl(URL.createObjectURL(audioBlob));
      }
    } catch (error) {
      console.error("TTS Error:", error);
      alert(t.error);
    } finally {
      setTtsLoading(false);
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-2"
      >
        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl shadow-xl mb-4 text-white">
          <Search size={32} />
        </div>
        <h2 className="text-3xl md:text-4xl font-black text-gray-900 uppercase tracking-tighter">
          {t.title}
        </h2>
        <p className="text-gray-500 font-medium text-sm md:text-base max-w-lg mx-auto">
          Suuraa irraa barreeffama dubbisuu, gaaffii furuu fi xinxala gadi fageenyaa Afaan Oromootiin.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Image Input Area */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-7 space-y-4"
        >
          <div className="relative aspect-video bg-gray-50 rounded-[2.5rem] border-4 border-dashed border-gray-200 flex flex-col items-center justify-center overflow-hidden shadow-inner group">
            <AnimatePresence mode="wait">
              {isCameraOpen ? (
                <motion.div 
                  key="camera"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-10 bg-black"
                >
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4 px-4">
                    <button 
                      onClick={capturePhoto}
                      className="bg-white text-black px-8 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-2xl hover:scale-105 transition-transform flex items-center gap-2"
                    >
                      <Camera size={18} /> {t.capture}
                    </button>
                    <button 
                      onClick={stopCamera}
                      className="bg-red-600 text-white px-8 py-3 rounded-full font-black uppercase tracking-widest text-xs shadow-2xl hover:scale-105 transition-transform flex items-center gap-2"
                    >
                      <X size={18} /> {t.close}
                    </button>
                  </div>
                  {cameraError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-white p-4 text-center">
                      <p className="font-bold">{cameraError}</p>
                    </div>
                  )}
                </motion.div>
              ) : image ? (
                <motion.div 
                  key="preview"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute inset-0"
                >
                  <img src={image} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute top-4 right-4 flex gap-2">
                    <button 
                      onClick={() => setImage(null)}
                      className="bg-white/90 backdrop-blur-md p-3 rounded-full text-red-600 shadow-xl hover:bg-white transition-colors"
                    >
                      <RefreshCw size={20} />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center p-8 space-y-4"
                >
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto shadow-lg text-4xl">
                    🖼️
                  </div>
                  <div className="space-y-1">
                    <p className="text-lg font-black text-gray-900 uppercase tracking-tight">Suuraa Filadhu</p>
                    <p className="text-sm text-gray-400 font-medium">Kaameeraa fayyadami ykn faayila ol-kaasi</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!isCameraOpen && !image && (
              <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={startCamera}
                  className="bg-white text-blue-600 p-4 rounded-2xl shadow-2xl hover:scale-110 transition-transform flex flex-col items-center gap-1"
                >
                  <Camera size={24} />
                  <span className="text-[10px] font-black uppercase tracking-widest">{t.camera}</span>
                </button>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-white text-blue-600 p-4 rounded-2xl shadow-2xl hover:scale-110 transition-transform flex flex-col items-center gap-1"
                >
                  <Upload size={24} />
                  <span className="text-[10px] font-black uppercase tracking-widest">{t.upload}</span>
                </button>
              </div>
            )}
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImageUpload} 
            accept="image/*" 
            className="hidden" 
          />
          <canvas ref={canvasRef} className="hidden" />
        </motion.div>

        {/* Right: Controls & Context */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-5 space-y-6"
        >
          <div className="bg-white p-6 rounded-[2rem] shadow-xl border border-gray-100 space-y-4">
            <div className="flex items-center gap-2 text-blue-600">
              <Sparkles size={20} />
              <span className="text-xs font-black uppercase tracking-widest">Context & Gaaffii</span>
            </div>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.placeholder}
              className="w-full h-40 p-4 rounded-2xl bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none resize-none text-sm font-medium transition-all"
            />
            
            <button
              onClick={handleAskAI}
              disabled={loading || !image}
              className={`w-full py-5 rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl relative overflow-hidden group ${loading || !image ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'}`}
            >
              <div className="relative z-10 flex items-center justify-center gap-3">
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>{t.solving}</span>
                  </>
                ) : (
                  <>
                    <Search size={20} />
                    <span>{t.ask}</span>
                  </>
                )}
              </div>
              {!loading && image && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              )}
            </button>
          </div>
        </motion.div>
      </div>

      {/* Results Section */}
      <AnimatePresence>
        {(response || audioUrl || loading) && (
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className="bg-white p-8 md:p-10 rounded-[3rem] shadow-2xl border-2 border-blue-100 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Search size={120} className="text-blue-600" />
            </div>
            
            <div className="relative z-10 space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-blue-600 flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-ping"></div>
                  {t.result}
                </h3>
                {response && !audioUrl && (
                  <button 
                    onClick={handleSpeak}
                    disabled={ttsLoading}
                    className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-full border border-blue-100 hover:bg-blue-100 transition-colors disabled:opacity-50"
                  >
                    {ttsLoading ? (
                      <RefreshCw size={16} className="text-blue-600 animate-spin" />
                    ) : (
                      <Volume2 size={16} className="text-blue-600" />
                    )}
                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
                      {ttsLoading ? t.speaking : t.speak}
                    </span>
                  </button>
                )}
                {audioUrl && (
                  <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-full border border-blue-100">
                    <Volume2 size={16} className="text-blue-600" />
                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{t.voiceResponse}</span>
                  </div>
                )}
              </div>
              
              <div className="space-y-8">
                {audioUrl && (
                  <div className="bg-gradient-to-r from-blue-600 to-blue-400 p-1 rounded-2xl shadow-lg">
                    <div className="bg-white p-4 rounded-xl">
                      <audio src={audioUrl} controls className="w-full h-10" autoPlay />
                    </div>
                  </div>
                )}

                {loading ? (
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-100 rounded-full w-3/4 animate-pulse"></div>
                    <div className="h-4 bg-gray-100 rounded-full w-full animate-pulse"></div>
                    <div className="h-4 bg-gray-100 rounded-full w-5/6 animate-pulse"></div>
                  </div>
                ) : response && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="prose prose-blue max-w-none"
                  >
                    <div className="text-gray-800 font-medium text-base md:text-lg leading-relaxed whitespace-pre-wrap bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                      {response}
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VisionAISection;
