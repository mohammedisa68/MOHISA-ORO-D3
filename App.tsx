
import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import LoginOverlay from './components/LoginOverlay';
import TTSSection from './components/TTSSection';
import ImageSection from './components/ImageSection';
import LiveSection from './components/LiveSection';
import WalletSection from './components/WalletSection';
import SettingsMenu from './components/SettingsMenu';
import HelpChatbot from './components/HelpChatbot';
import ProfileSection from './components/ProfileSection';
import SocialLocationSection from './components/SocialLocationSection';
import QuranSection from './components/QuranSection';
import ScreenRecorder from './components/ScreenRecorder';
import VoiceCallSection from './components/VoiceCallSection';
import VideoSection from './components/VideoSection';
import TaskListSection from './components/TaskListSection';
import VisionAISection from './components/VisionAISection';
import ServiceUnavailable from './components/ServiceUnavailable';
import { Language, User } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<'home' | 'tts' | 'image' | 'live' | 'wallet' | 'profile' | 'social' | 'quran' | 'recorder' | 'voice' | 'video' | 'tasks' | 'vision'>('home');
  const [isInitializing, setIsInitializing] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isScrollingRef = useRef(false);

  // Global Screen Recorder State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<'screen' | 'camera'>('screen');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startRecording = async () => {
    try {
      const getDisplayMedia = 
        navigator.mediaDevices?.getDisplayMedia?.bind(navigator.mediaDevices) || 
        (navigator as any).getDisplayMedia?.bind(navigator);

      let screenStream: MediaStream | null = null;
      let micStream: MediaStream | null = null;
      let combinedStream: MediaStream;
      let mode: 'screen' | 'camera' = 'screen';

      if (getDisplayMedia) {
        try {
          // 1. Get Screen Stream (with system audio if supported)
          screenStream = await getDisplayMedia({
            video: true,
            audio: true // This captures system/tab audio
          });
          mode = 'screen';

          // 2. Get Microphone Stream
          try {
            micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          } catch (e) {
            console.warn("Microphone access denied, recording system audio only.");
          }

          // 3. Mix Audio Tracks if both exist
          if (micStream && screenStream.getAudioTracks().length > 0) {
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const destination = audioCtx.createMediaStreamDestination();

            // Source 1: System Audio
            const systemSource = audioCtx.createMediaStreamSource(screenStream);
            systemSource.connect(destination);

            // Source 2: Microphone
            const micSource = audioCtx.createMediaStreamSource(micStream);
            micSource.connect(destination);

            // Combine Video from Screen + Mixed Audio
            combinedStream = new MediaStream([
              ...screenStream.getVideoTracks(),
              ...destination.stream.getAudioTracks()
            ]);
          } else if (micStream) {
            // Screen has no audio, use Mic only
            combinedStream = new MediaStream([
              ...screenStream.getVideoTracks(),
              ...micStream.getAudioTracks()
            ]);
          } else {
            // Use whatever screenStream has
            combinedStream = screenStream;
          }
        } catch (e) {
          if ((e as Error).name === 'NotAllowedError') return;
          // Fallback to camera
          combinedStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          mode = 'camera';
        }
      } else {
        // Fallback for mobile
        combinedStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        mode = 'camera';
      }

      setRecordingMode(mode);
      chunksRef.current = [];
      
      const mimeTypes = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4'
      ];
      const supportedMimeType = mimeTypes.find(type => MediaRecorder.isTypeSupported(type)) || '';

      const mediaRecorder = new MediaRecorder(combinedStream, supportedMimeType ? { mimeType: supportedMimeType } : {});
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: supportedMimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        
        // Stop all tracks
        combinedStream.getTracks().forEach(track => track.stop());
        if (screenStream) screenStream.getTracks().forEach(track => track.stop());
        if (micStream) micStream.getTracks().forEach(track => track.stop());
        
        setIsRecording(false);
      };

      combinedStream.getVideoTracks()[0].onended = () => {
        if (mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setVideoUrl(null);
    } catch (err) {
      console.error("Recording Error:", err);
      if ((err as Error).name !== 'NotAllowedError') {
        alert(language === 'om' ? "Dogoggorri uumameera. Maaloo hayyama kaameraa fi maayikiin kenni." : "An error occurred. Please grant camera and microphone permissions.");
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const tabs = ['home', 'voice', 'quran', 'video', 'tasks', 'recorder', 'tts', 'image', 'vision', 'live', 'social', 'wallet', 'profile'] as const;

  useEffect(() => {
    if (scrollContainerRef.current && !isScrollingRef.current) {
      const index = tabs.indexOf(activeTab as any);
      if (index !== -1) {
        const container = scrollContainerRef.current;
        const targetScrollLeft = index * container.offsetWidth;
        container.scrollTo({
          left: targetScrollLeft,
          behavior: 'smooth'
        });
      }
    }
  }, [activeTab]);

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const index = Math.round(container.scrollLeft / container.offsetWidth);
      const newTab = tabs[index];
      if (newTab && newTab !== activeTab) {
        isScrollingRef.current = true;
        setActiveTab(newTab as any);
        // Reset the flag after a short delay to allow the useEffect to ignore this change
        setTimeout(() => {
          isScrollingRef.current = false;
        }, 100);
      }
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!isGuest) {
        if (firebaseUser) {
          // Check for email verification for password provider
          const isPasswordProvider = firebaseUser.providerData.some(p => p.providerId === 'password');
          if (isPasswordProvider && !firebaseUser.emailVerified) {
            setUser(null);
            setIsInitializing(false);
            return;
          }

          setUser({
            email: firebaseUser.email || '',
            fullName: firebaseUser.displayName || 'User',
            username: (firebaseUser.email || '').split('@')[0] || 'user',
            phone: firebaseUser.phoneNumber || '',
            photoURL: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${firebaseUser.displayName || 'User'}&background=random`,
            bio: "MOHISA ORO AI User 🚀",
            walletBalance: 0,
            stats: { 
              ttsCount: 0, 
              sttCount: 0, 
              imagesCount: 0, 
              videosCount: 0, 
              audioRecordedCount: 0,
              liveMinutes: 0, 
              sharesCount: 0, 
              giftsSent: 0, 
              giftsReceived: 0,
              giftsBought: 0,
              giftsSold: 0,
              quranAyahsCount: 0
            },
            history: []
          });
        } else {
          setUser(null);
        }
      }
      setIsInitializing(false);
    });
    return () => unsubscribe();
  }, [isGuest]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setIsGuest(false);
      setActiveTab('home');
    } catch (e) {
      setUser(null);
      setIsGuest(false);
    }
  };

  const handleFreeLogin = (guestUser: User) => {
    const fullGuest: User = {
        ...guestUser,
        bio: "Guest Explorer 🌍",
        walletBalance: 100,
        stats: { ...guestUser.stats, quranAyahsCount: 0 },
        history: [{ id: 'g1', type: 'IMAGE', timestamp: new Date().toISOString(), detail: 'Welcome to Mohisa AI!' }]
    };
    setUser(fullGuest);
    setIsGuest(true);
    setIsInitializing(false);
  };

  const getT = (lang: Language) => {
    const content = {
      om: {
        welcome: "Baga Nagaan Dhuftan",
        logout: "Ba'i",
          tabs: {
            home: "Fuula Duraa",
            quran: "Quran",
            voice: "Voice Call",
            video: "Viidiyoo",
            tts: "Sagalee",
            image: "Suuraa",
            live: "Live",
            social: "Social & GPS",
            wallet: "Wallet",
            recorder: "Waraabbii",
            tasks: "Hojiiwwan",
            vision: "Vision AI",
            profile: "Profile"
          },
        footer: "MOHISA ORO AI DEVELOPED BY MOHAMMED ISA INVINCIBLE APP",
        homeTitle: "MOHISA ORO AI",
        homeSubtitle: "Teeknooloojii Dhaloota Haaraa!",
        homeDesc: "Addunyaa Afaan Oromoo fi Teeknooloojii walitti fidne. Appilikeeshinii Kalaqa Sammuu Namaa Butu!",
        features: ["📖 Qiraatii Qur'aana AI", "🗣️ Barreeffama gara Sagaleetti", "🎨 Suuraa AI Uumuu", "🌍 Hiikkaa Afaanota 7", "📡 Live Chat AI woliin", "📍 Social & GPS Location"],
        startBtn: "Jalqabi"
      },
      en: {
        welcome: "Welcome",
        logout: "Logout",
          tabs: {
            home: "Home",
            quran: "Quran",
            voice: "Voice Call",
            video: "Video",
            tts: "TTS",
            image: "Image",
            live: "Live",
            social: "Social & GPS",
            wallet: "Wallet",
            recorder: "Recorder",
            tasks: "Tasks",
            vision: "Vision AI",
            profile: "Profile"
          },
        footer: "MOHISA ORO AI DEVELOPED BY MOHAMMED ISA INVINCIBLE APP",
        homeTitle: "MOHISA ORO AI",
        homeSubtitle: "Next Generation Technology!",
        homeDesc: "Bridging Afaan Oromo with global technology. A mind-blowing app!",
        features: ["📖 AI Quran Recitation", "🗣️ Text to Speech", "🎨 AI Image Gen", "🌍 7+ Languages", "📡 Live Chat", "📍 Social & GPS Location"],
        startBtn: "Get Started"
      }
    };
    return (content as any)[lang] || content.en;
  };

  const t = getT(language);

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center mohisa-diagonal-bg">
        <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <LoginOverlay language={language} setLanguage={setLanguage} onLogin={handleFreeLogin} />;
  }

  return (
    <div className="min-h-screen flex flex-col font-sans text-gray-900 mohisa-diagonal-bg relative overflow-x-hidden overflow-y-auto selection:bg-pink-200">
      <header className="bg-white/80 backdrop-blur-2xl text-gray-900 p-3 md:p-4 shadow-2xl sticky top-0 z-50 border-b border-black/10">
        <div className="max-w-6xl mx-auto flex justify-between items-center px-2 md:px-0">
          {/* Left: Chatbot */}
          <div className="flex items-center space-x-2 md:space-x-4">
            <HelpChatbot language={language} position="top" />
          </div>

          {/* Center: Marquee Text */}
          <div className="flex-1 flex justify-center overflow-hidden mx-4">
            <div className="whitespace-nowrap animate-marquee-fast flex items-center">
              <span className="text-[10px] md:text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 uppercase tracking-[0.2em] md:tracking-[0.4em] px-4">
                {t.footer}
              </span>
            </div>
          </div>

          {/* Right: Settings & Profile */}
          <div className="flex items-center space-x-2 md:space-x-4">
            <SettingsMenu language={language} setLanguage={setLanguage} user={user} onOpenProfile={() => setActiveTab('profile')} onLogout={handleLogout} />
            <button onClick={() => setActiveTab('profile')} className="relative group focus:outline-none">
                <div className="absolute -inset-0.5 rounded-full overflow-hidden opacity-100 group-hover:scale-110 transition-transform">
                    <div className="absolute top-[-100%] left-[-100%] w-[300%] h-[300%] animate-[rotate-aura_4s_linear_infinite]" 
                         style={{ background: 'conic-gradient(#00f5d4, #00ff00, #a855f7, #ff006e, #00f5d4)' }}></div>
                </div>
                <div className="relative w-8 h-8 md:w-10 md:h-10 bg-white rounded-full overflow-hidden border-2 border-purple-500/50 z-10">
                    <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
                </div>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-2 md:p-6 mb-40 md:mb-48">
        <div className="max-w-4xl mx-auto relative group">
          <div className="absolute -inset-[2px] md:-inset-[3px] rounded-[2.1rem] md:rounded-[3.1rem] overflow-hidden opacity-70 group-hover:opacity-100 transition-opacity">
            <div className="absolute top-[-100%] left-[-100%] w-[300%] h-[300%] animate-[rotate-aura_8s_linear_infinite]" 
                 style={{ background: 'conic-gradient(#00f5d4, #00ff00, #a855f7, #ff006e, #00f5d4)' }}></div>
          </div>
          <div 
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="relative glass-panel rounded-[2rem] md:rounded-[3rem] p-1 md:p-2 shadow-2xl min-h-[450px] md:min-h-[500px] z-10 overflow-x-auto overflow-y-hidden flex snap-x snap-mandatory no-scrollbar scroll-smooth touch-pan-y"
          >
            {/* Home Section */}
            <div className="min-w-full snap-start overflow-y-auto overflow-x-hidden">
               <div className="p-4 md:p-8 flex flex-col items-center text-center space-y-6 md:space-y-8 h-full">
                  <div className="w-20 h-20 md:w-24 md:h-24 relative overflow-hidden rounded-full flex items-center justify-center shadow-2xl animate-bounce-slow">
                      <div className="absolute top-[-100%] left-[-100%] w-[300%] h-[300%] animate-[rotate-aura_2s_linear_infinite]" 
                           style={{ background: 'conic-gradient(#00f5d4, #00ff00, #a855f7, #ff006e, #00f5d4)' }}></div>
                      <div className="absolute inset-1.5 bg-white rounded-full flex items-center justify-center text-3xl md:text-4xl">🚀</div>
                  </div>
                  <div className="px-2">
                    <h2 className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-700 to-pink-600 mb-1 md:mb-2">{t.homeTitle}</h2>
                    <h3 className="text-base md:text-lg font-bold text-gray-800 mb-3 md:mb-4">{t.homeSubtitle}</h3>
                    <p className="text-xs md:text-gray-700 font-medium max-w-xl mx-auto leading-relaxed">{t.homeDesc}</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4 w-full max-w-2xl text-left text-[10px] md:text-xs font-bold">
                    {[
                      { id: 'quran', icon: '📖', label: t.tabs.quran },
                      { id: 'tts', icon: '🗣️', label: t.tabs.tts },
                      { id: 'image', icon: '🎨', label: t.tabs.image },
                      { id: 'vision', icon: '👁️', label: t.tabs.vision },
                      { id: 'live', icon: '📡', label: t.tabs.live },
                      { id: 'social', icon: '📍', label: t.tabs.social },
                      { id: 'voice', icon: '📞', label: t.tabs.voice },
                      { id: 'video', icon: '🎥', label: t.tabs.video },
                      { id: 'tasks', icon: '📋', label: t.tabs.tasks },
                      { id: 'recorder', icon: '⏺️', label: t.tabs.recorder },
                      { id: 'wallet', icon: '💰', label: t.tabs.wallet }
                    ].map((feat) => (
                      <button 
                        key={feat.id} 
                        onClick={() => setActiveTab(feat.id as any)}
                        className="bg-white/80 p-3 md:p-4 rounded-2xl shadow-sm border border-white/60 hover:scale-[1.05] hover:bg-white transition-all flex flex-col items-center justify-center gap-2 group"
                      >
                        <span className="text-xl md:text-2xl group-hover:scale-125 transition-transform">{feat.icon}</span>
                        <span className="text-center truncate w-full">{feat.label}</span>
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setActiveTab('quran')} className="aura-btn">
                      <div className="aura-effect"></div>
                      <div className="aura-content text-base md:text-lg py-3 px-8 md:py-4 md:px-10">{t.startBtn}</div>
                  </button>
               </div>
            </div>

            {/* Voice Call Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <VoiceCallSection user={user} language={language} />
            </div>

            {/* Quran Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <QuranSection language={language} user={user} />
            </div>

            {/* Video Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <ServiceUnavailable language={language} title={t.tabs.video} icon="🎥" />
            </div>

            {/* Task List Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <TaskListSection language={language} />
            </div>

            {/* Recorder Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <ScreenRecorder 
                language={language} 
                isRecording={isRecording}
                recordingMode={recordingMode}
                videoUrl={videoUrl}
                recordingTime={recordingTime}
                onStart={startRecording}
                onStop={stopRecording}
              />
            </div>

            {/* TTS Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <TTSSection language={language} />
            </div>

            {/* Image Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <ImageSection language={language} />
            </div>

            {/* Vision AI Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <VisionAISection language={language} />
            </div>

            {/* Live Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <LiveSection language={language} />
            </div>

            {/* Social Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <ServiceUnavailable language={language} title={t.tabs.social} icon="📍" />
            </div>

            {/* Wallet Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <ServiceUnavailable language={language} title={t.tabs.wallet} icon="💰" />
            </div>

            {/* Profile Section */}
            <div className="min-w-full snap-start overflow-y-auto">
              <ProfileSection user={user} language={language} onUpdate={(updated) => setUser(updated)} />
            </div>
          </div>
        </div>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white/40 backdrop-blur-3xl z-[100] border-t border-white/40 flex flex-col shadow-[0_-20px_50px_rgba(0,0,0,0.1)] rounded-t-[2.5rem] overflow-hidden p-2 md:p-4">
        <nav className="flex overflow-x-auto no-scrollbar snap-x snap-proximity scroll-smooth gap-3 md:gap-4 px-4 py-2">
          {Object.entries(t.tabs).map(([key, label]) => (
            <button 
              key={key} 
              onClick={() => setActiveTab(key as any)} 
              className={`flex-none relative group transition-all duration-300 snap-center rounded-full overflow-hidden p-[2px] ${activeTab === key ? 'scale-110 shadow-lg' : 'hover:scale-105'}`}
            >
              {activeTab === key && (
                <div className="absolute top-[-100%] left-[-100%] w-[300%] h-[300%] animate-[rotate-aura_2s_linear_infinite]" 
                     style={{ background: 'conic-gradient(#00f5d4, #00ff00, #a855f7, #ff006e, #00f5d4)' }}></div>
              )}
              <div className={`relative z-10 px-6 py-3 md:px-8 md:py-4 rounded-full font-black uppercase tracking-widest text-[10px] md:text-xs transition-all ${activeTab === key ? 'bg-white text-black' : 'bg-white/80 text-gray-600 hover:bg-white'}`}>
                {label as string}
              </div>
            </button>
          ))}
        </nav>
      </footer>

      <style>{`
        @font-face { font-family: 'Amiri'; src: url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap'); }
        @keyframes rotate-aura { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        @keyframes marquee-fast { 0% { transform: translateX(0); } 100% { transform: translateX(-100%); } }
        .animate-marquee { animation: marquee 25s linear infinite; }
        .animate-marquee-fast { animation: marquee-fast 15s linear infinite; }
        .animate-bounce-slow { animation: bounce 3s infinite; }
        .animate-spin-slow { animation: spin 8s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes bounce { 0%, 100% { transform: translateY(-5%); } 50% { transform: translateY(0); } }
        @keyframes nav-slide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-nav-slide { animation: nav-slide 2s linear infinite; }
        
        @keyframes float {
          0%, 100% { transform: translateY(0) scale(1.1); }
          50% { transform: translateY(-5px) scale(1.15); }
        }
        .animate-float { animation: float 3s ease-in-out infinite; }

        .dir-rtl { direction: rtl; }
        
        .glass-panel {
          background: rgba(255, 255, 255, 0.7);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.4);
          animation: panel-float 6s ease-in-out infinite;
        }

        @keyframes panel-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        
        /* Custom Scrollbar Styles */
        ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        ::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.05);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #a855f7, #ff006e);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #ff006e, #a855f7);
        }
        
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

export default App;
