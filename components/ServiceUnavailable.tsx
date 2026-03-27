
import React from 'react';
import { Language } from '../types';

interface ServiceUnavailableProps {
  language: Language;
  title: string;
  icon: string;
}

const ServiceUnavailable: React.FC<ServiceUnavailableProps> = ({ language, title, icon }) => {
  const getT = (lang: Language) => {
    const base = {
      om: {
        message: "Tajaajilli kun yeroof hin jiru. Maaloo hanga tajaajilli deebi'utti obsaan eigaa.",
        subMessage: "Service not supported, Please wait Until services restarted"
      },
      en: {
        message: "This service is currently unavailable.",
        subMessage: "Service not supported, Please wait Until services restarted"
      }
    };
    return (base as any)[lang] || base.en;
  };
  const t = getT(language);

  return (
    <div className="p-8 flex flex-col items-center justify-center text-center space-y-6 min-h-[400px] animate-fade-in">
      <div className="w-24 h-24 md:w-32 md:h-32 relative overflow-hidden rounded-full flex items-center justify-center shadow-2xl">
          <div className="absolute top-[-100%] left-[-100%] w-[300%] h-[300%] animate-[rotate-aura_4s_linear_infinite]" 
               style={{ background: 'conic-gradient(#ff006e, #ffbe0b, #fb5607, #ff006e)' }}></div>
          <div className="absolute inset-2 bg-white rounded-full flex items-center justify-center text-4xl md:text-5xl">{icon}</div>
      </div>
      
      <div className="max-w-md">
        <h2 className="text-2xl md:text-3xl font-black text-gray-800 mb-4 uppercase tracking-tighter">{title}</h2>
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl shadow-inner">
          <p className="text-red-700 font-bold text-sm md:text-base mb-2">
            {t.message}
          </p>
          <p className="text-red-500 font-black text-xs md:text-sm uppercase tracking-widest animate-pulse">
            {t.subMessage}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-gray-400 font-bold text-[10px] md:text-xs uppercase tracking-[0.3em]">
        <span className="w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
        Maintenance Mode
      </div>
    </div>
  );
};

export default ServiceUnavailable;
