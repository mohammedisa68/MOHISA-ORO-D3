
import React, { useState, useRef, useEffect } from 'react';
import { Language, User } from '../types';

interface SettingsMenuProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  user: User | null;
  onOpenProfile: () => void;
  onLogout: () => void;
}

const SettingsMenu: React.FC<SettingsMenuProps> = ({ language, setLanguage, user, onOpenProfile, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const languages = [
    { id: 'om', label: 'Afaan Oromoo', flag: '🇪🇹' },
    { id: 'en', label: 'English', flag: '🇺🇸' },
    { id: 'am', label: 'Amharic', flag: '🇪🇹' }
  ];

  const currentLang = languages.find(l => l.id === language) || languages[1];

  const handleShare = async () => {
    const text = language === 'om' 
      ? 'MOHISA ORO AI: Barreeffama gara sagaleetti, suuraa fi video AI Afaan Oromootiin! Fayyadamiitii Badhaafami!'
      : 'MOHISA ORO AI: Text-to-Speech, Image & Video AI in Afaan Oromo! Use and Get Awards!';

    try {
      if (navigator.share) {
        await navigator.share({ title: 'MOHISA ORO AI', text, url: window.location.origin });
      } else {
        await navigator.clipboard.writeText(`${text} - ${window.location.origin}`);
        alert("Link Copied!");
      }
    } catch (e) { console.warn(e); }
    setIsOpen(false);
  };

  const t = {
    om: {
      settings: "Sajataa",
      profile: "Proofayila",
      share: "Badhaafami",
      logout: "Ba'i",
      close: "Cufi"
    },
    en: {
      settings: "Settings",
      profile: "Profile",
      share: "Share & Award",
      logout: "Logout",
      close: "Close"
    }
  }[language] || { settings: "Settings", profile: "Profile", share: "Share & Award", logout: "Logout", close: "Close" };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/20 hover:bg-white/20 transition-all active:scale-90 shadow-lg"
        title={t.settings}
      >
        <span className="text-2xl animate-spin-slow">⚙️</span>
      </button>

      {isOpen && (
        <div className="absolute top-16 right-0 w-56 bg-black/90 backdrop-blur-2xl rounded-3xl border border-white/20 shadow-2xl overflow-hidden z-[250] animate-in fade-in zoom-in duration-200 origin-top-right">
          <div className="p-4 border-b border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-pink-500">
              <img src={user?.photoURL} alt="User" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-white font-black text-[10px] truncate uppercase tracking-wider">{user?.fullName}</p>
              <p className="text-gray-400 text-[8px] truncate">@{user?.username}</p>
            </div>
          </div>
          
          <div className="p-2 space-y-1">
            <div className="px-3 py-2 border-b border-white/5 mb-1">
              <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-2">Language / Afaan</p>
              <div className="relative">
                <button 
                  onClick={() => setIsLangOpen(!isLangOpen)}
                  className="w-full flex items-center justify-between px-3 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-all group"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs">{currentLang.flag}</span>
                    <span className="text-[10px] text-white font-bold">{currentLang.label}</span>
                  </div>
                  <span className={`text-[10px] text-gray-500 transition-transform duration-300 ${isLangOpen ? 'rotate-180' : ''}`}>▼</span>
                </button>

                {isLangOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden z-[300] shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                    {languages.map((lang) => (
                      <button
                        key={lang.id}
                        onClick={() => { 
                          setLanguage(lang.id as Language); 
                          setIsLangOpen(false); 
                        }}
                        className={`w-full text-left px-3 py-2.5 text-[10px] font-bold transition-all flex items-center gap-2 ${language === lang.id ? 'bg-pink-500 text-white' : 'text-gray-400 hover:bg-white/5'}`}
                      >
                        <span>{lang.flag}</span>
                        <span>{lang.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button 
              onClick={() => { onOpenProfile(); setIsOpen(false); }}
              className="w-full flex items-center gap-3 p-3 text-white hover:bg-white/10 rounded-2xl transition-colors text-left group"
            >
              <span className="text-lg group-hover:scale-125 transition-transform">👤</span>
              <span className="text-[10px] font-black uppercase tracking-widest">{t.profile}</span>
            </button>
            
            <button 
              onClick={handleShare}
              className="w-full flex items-center gap-3 p-3 text-white hover:bg-white/10 rounded-2xl transition-colors text-left group"
            >
              <span className="text-lg group-hover:scale-125 transition-transform">🎁</span>
              <span className="text-[10px] font-black uppercase tracking-widest">{t.share}</span>
            </button>

            <button 
              onClick={() => { onLogout(); setIsOpen(false); }}
              className="w-full flex items-center gap-3 p-3 text-red-400 hover:bg-red-500/10 rounded-2xl transition-colors text-left group"
            >
              <span className="text-lg group-hover:scale-125 transition-transform">🚪</span>
              <span className="text-[10px] font-black uppercase tracking-widest">{t.logout}</span>
            </button>
          </div>

          <button 
            onClick={() => setIsOpen(false)}
            className="w-full p-3 text-gray-500 hover:text-white text-[9px] font-black uppercase tracking-[0.3em] transition-colors border-t border-white/5"
          >
            {t.close}
          </button>
        </div>
      )}
    </div>
  );
};

export default SettingsMenu;
