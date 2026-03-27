
import React, { useState, useRef, useEffect } from 'react';
import { Language } from '../types';

interface ScreenRecorderProps {
  language: Language;
  isRecording: boolean;
  recordingMode: 'screen' | 'camera';
  videoUrl: string | null;
  recordingTime: number;
  onStart: () => void;
  onStop: () => void;
}

const ScreenRecorder: React.FC<ScreenRecorderProps> = ({ 
  language, 
  isRecording, 
  recordingMode,
  videoUrl, 
  recordingTime, 
  onStart, 
  onStop 
}) => {
  const t = {
    om: {
      title: "Waraabbii (Video)",
      desc: "Appii kana ykn kaameraa kee fayyadamuun waraabi.",
      start: "Waraabbii Jalqabi",
      stop: "Dhaabi",
      download: "Download Video",
      error: "Dogoggorri uumameera. Maaloo irra deebi'ii yaali.",
      recording: "Waraabaa jira...",
      time: "Yeroo:",
      modeScreen: "Screen",
      modeCamera: "Kaameraa"
    },
    en: {
      title: "Recorder (Video)",
      desc: "Record this app or your camera.",
      start: "Start Recording",
      stop: "Stop Recording",
      download: "Download Video",
      error: "An error occurred. Please try again.",
      recording: "Recording...",
      time: "Time:",
      modeScreen: "Screen",
      modeCamera: "Camera"
    }
  }[language] || {
    title: "Recorder",
    desc: "Record your screen or camera.",
    start: "Start",
    stop: "Stop",
    download: "Download",
    error: "Error",
    recording: "Recording...",
    time: "Time:",
    modeScreen: "Screen",
    modeCamera: "Camera"
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <div className="bg-white/90 backdrop-blur-2xl p-6 md:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border border-white shadow-2xl space-y-6 md:space-y-8">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 md:w-24 md:h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 relative">
            <span className={`text-3xl md:text-5xl ${isRecording ? 'animate-pulse' : ''}`}>
              {recordingMode === 'screen' ? '🖥️' : '📸'}
            </span>
            {isRecording && (
              <div className="absolute -top-1 -right-1 w-4 h-4 md:w-6 md:h-6 bg-red-500 rounded-full border-2 md:border-4 border-white animate-ping"></div>
            )}
          </div>
          <h3 className="text-xl md:text-3xl font-black text-gray-900 uppercase tracking-tight">{t.title}</h3>
          <p className="text-[10px] md:text-xs font-bold text-gray-400 uppercase tracking-widest px-4 leading-relaxed">{t.desc}</p>
          
          {isRecording && (
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-100 rounded-full">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">
                {recordingMode === 'screen' ? t.modeScreen : t.modeCamera}
              </span>
            </div>
          )}
        </div>

        {isRecording && (
          <div className="flex flex-col items-center justify-center p-6 md:p-8 bg-red-50 rounded-3xl border-2 border-red-100 animate-pulse shadow-inner">
            <span className="text-[8px] md:text-[10px] font-black text-red-600 uppercase tracking-[0.3em] mb-2">{t.recording}</span>
            <span className="text-3xl md:text-5xl font-mono font-black text-red-600 tracking-tighter">{formatTime(recordingTime)}</span>
          </div>
        )}

        <div className="flex gap-4">
          {!isRecording ? (
            <button 
              onClick={onStart}
              className="flex-1 aura-btn h-14 md:h-20 shadow-xl group"
            >
              <div className="aura-effect" style={{background: 'linear-gradient(to right, #ef4444, #f87171)'}}></div>
              <div className="aura-content text-white font-black text-xs md:text-lg uppercase tracking-widest flex items-center justify-center gap-2">
                <span className="group-hover:scale-125 transition-transform">⏺️</span> {t.start}
              </div>
            </button>
          ) : (
            <button 
              onClick={onStop}
              className="flex-1 py-4 md:py-6 bg-gray-900 text-white rounded-2xl md:rounded-[2.5rem] font-black text-xs md:text-lg uppercase tracking-widest hover:bg-black shadow-2xl transition-all flex items-center justify-center gap-3 active:scale-95"
            >
              <div className="w-2 h-2 md:w-3 md:h-3 bg-red-500 rounded-full animate-ping"></div>
              {t.stop}
            </button>
          )}
        </div>

        {videoUrl && (
          <div className="pt-6 md:pt-10 border-t-2 border-gray-100 animate-slide-up space-y-4 md:space-y-6">
            <div className="relative rounded-[2rem] md:rounded-[3rem] overflow-hidden shadow-2xl border-4 md:border-8 border-white bg-black aspect-video flex items-center justify-center">
              <video src={videoUrl} controls className="w-full h-full object-contain" />
            </div>
            <a 
              href={videoUrl} 
              download={`mohisa-${recordingMode}-record.webm`}
              className="aura-btn w-full h-12 md:h-16"
            >
              <div className="aura-effect"></div>
              <div className="aura-content text-white font-black text-[10px] md:text-sm uppercase tracking-widest flex items-center justify-center gap-2">
                <span>📥</span> {t.download}
              </div>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScreenRecorder;
