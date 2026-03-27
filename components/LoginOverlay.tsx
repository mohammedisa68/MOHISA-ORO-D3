
import React, { useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendEmailVerification, 
  signInWithPopup, 
  updateProfile,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult
} from "firebase/auth";
import { auth, googleProvider, facebookProvider } from "../firebase";
import { User, Language } from '../types';

interface LoginOverlayProps {
  onLogin: (user: User) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
}

const LoginOverlay: React.FC<LoginOverlayProps> = ({ onLogin, language, setLanguage }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isPhoneAuth, setIsPhoneAuth] = useState(false);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    username: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);

  const getT = (lang: Language) => {
    const base = {
      om: {
        loginTitle: "Seeni",
        signupTitle: "Galmaa'i",
        email: "Gmail / Imeeyilii",
        password: "Jecha Darbi",
        fullName: "Maqaa Guutuu",
        submitLogin: "Seeni",
        submitSignup: "Galmaa'i",
        switchSignup: "Akkaawuntii hin qabduu? Galmaa'i",
        switchLogin: "Akkaawuntii qabdaa? Seeni",
        welcome: "MOHISA ORO AI",
        orContinue: "Yookiin kanaan seeni:",
        verificationSent: "Xalayaan mirkaneessaa gmail keetti ergantee jirti! Maaloo gmail kee ilaali.",
        emailNotVerified: "Gmail kee hin mirkaneeffamne. Maaloo gmail kee ilaali yookiin linc-ii haaraa gaafadhu.",
        resendEmail: "Linc-ii mirkaneessaa deebisii ergi",
        errorTitle: "Dogoggora:",
        processing: "Hojjechaa jira...",
        freeLogin: "Seensa Bilisaa (Guest Mode)",
        authErrorMsg: "Maqaa fayyadamaa yookiin jechi darbi sirrii miti, maaloo irra deebi'ii yaali",
        tryAgain: "Irra deebi'ii yaali",
        assistantMode: "Gargaarsa AI (Assistant Mode)",
        tooManyAttempts: "Yaalii baay'ee gootee jirta! Gargaarsa AI fayyadami.",
        phoneAuth: "Bilbilaan Seeni",
        sendCode: "Koodii Ergi",
        verifyCode: "Koodii Mirkaneessi",
        phonePlaceholder: "+2519...",
        codePlaceholder: "Koodii 6...",
        backToEmail: "Gmail-itti deebi'i"
      },
      en: {
        loginTitle: "Login",
        signupTitle: "Sign Up",
        email: "Gmail / Email",
        password: "Password",
        fullName: "Full Name",
        submitLogin: "Login",
        submitSignup: "Sign Up",
        switchSignup: "Don't have an account? Sign Up",
        switchLogin: "Already have an account? Login",
        welcome: "MOHISA ORO AI",
        orContinue: "Or continue with:",
        verificationSent: "A verification link has been sent to your email! Please check your inbox.",
        emailNotVerified: "Your email is not verified. Please check your inbox or request a new link.",
        resendEmail: "Resend verification email",
        errorTitle: "Error:",
        processing: "Processing...",
        freeLogin: "Free Login (Guest Mode)",
        authErrorMsg: "Username or password wrong, please try again.",
        tryAgain: "Try Again",
        assistantMode: "AI Assistant Mode",
        tooManyAttempts: "Too many failed attempts! Try Assistant Mode.",
        phoneAuth: "Login with Phone",
        sendCode: "Send Code",
        verifyCode: "Verify Code",
        phonePlaceholder: "+1...",
        codePlaceholder: "6-digit code",
        backToEmail: "Back to Email Login"
      }
    };
    return (base as any)[lang] || base.en;
  };
  
  const t = getT(language);

  const formatError = (msg: string) => {
    if (msg.includes('auth/invalid-credential')) return t.authErrorMsg;
    if (msg.includes('auth/operation-not-allowed')) return language === 'om' ? "Maaloo Firebase Console irratti Sign-in Method kana 'Enable' godhi." : "Please enable this Sign-in Method in the Firebase Console.";
    if (msg.includes('auth/unauthorized-domain')) return language === 'om' ? "Domain kun 'Authorized Domains' keessatti hin ida'amne. Maaloo Firebase Console irratti ida'i." : "This domain is not in the 'Authorized Domains' list. Please add it in the Firebase Console.";
    return msg;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
        if (!userCredential.user.emailVerified) {
          setNeedsVerification(true);
          setError(t.emailNotVerified);
          await auth.signOut();
          return;
        }
        setFailedAttempts(0);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        if (userCredential.user) {
          await updateProfile(userCredential.user, { displayName: formData.fullName });
          await sendEmailVerification(userCredential.user);
          setNeedsVerification(true);
          setError(t.verificationSent);
          await auth.signOut();
        }
      }
    } catch (err: any) {
      if (isLogin) {
        setFailedAttempts(prev => prev + 1);
      }
      setError(formatError(err.message));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // We need to sign in again to send verification if we signed out
      const userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
      await sendEmailVerification(userCredential.user);
      await auth.signOut();
      setError(t.verificationSent);
    } catch (err: any) {
      setError(formatError(err.message));
    } finally {
      setIsLoading(false);
    }
  };
  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    setIsLoading(true);
    setError(null);
    try {
      const authProvider = provider === 'google' ? googleProvider : facebookProvider;
      await signInWithPopup(auth, authProvider);
    } catch (err: any) {
      setError(formatError(err.message));
    } finally {
      setIsLoading(false);
    }
  };

  const setupRecaptcha = () => {
    if (!(window as any).recaptchaVerifier) {
      (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': () => {}
      });
    }
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.phone) return;
    setIsLoading(true);
    setError(null);
    try {
      setupRecaptcha();
      const appVerifier = (window as any).recaptchaVerifier;
      const result = await signInWithPhoneNumber(auth, formData.phone, appVerifier);
      setConfirmationResult(result);
    } catch (err: any) {
      setError(formatError(err.message));
      if ((window as any).recaptchaVerifier) {
        (window as any).recaptchaVerifier.clear();
        (window as any).recaptchaVerifier = null;
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult || !verificationCode) return;
    setIsLoading(true);
    setError(null);
    try {
      await confirmationResult.confirm(verificationCode);
    } catch (err: any) {
      setError(formatError(err.message));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFreeLogin = () => {
    // Fixed: Added missing quranAyahsCount to satisfy UsageStats interface
    const guestUser: User = {
      fullName: language === 'om' ? 'Fayyadamaa Bilisaa' : 'Guest User',
      username: 'guest',
      email: 'guest@mohisa.ai',
      phone: '',
      photoURL: 'https://ui-avatars.com/api/?name=Guest&background=00f5d4&color=fff',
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
    };
    onLogin(guestUser);
  };

  return (
    <div className="fixed inset-0 mohisa-diagonal-bg flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white/95 backdrop-blur-2xl w-full max-w-md rounded-[3rem] p-8 shadow-2xl relative overflow-hidden border border-white/50 ring-8 ring-white/10">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-600 via-white to-black"></div>
        
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-3xl font-black text-gray-900 mb-1 tracking-tight">{t.welcome}</h1>
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.3em]">Professional Afaan Oromo AI</p>
            </div>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-gray-100 text-gray-900 text-[10px] rounded-lg px-2 py-1 border border-gray-200 font-black outline-none uppercase cursor-pointer"
            >
              <option value="om">Afaan Oromoo</option>
              <option value="en">English</option>
              <option value="am">Amharic</option>
            </select>
          </div>

          <h2 className="text-2xl font-black text-gray-800 mb-6">{isLogin ? t.loginTitle : t.signupTitle}</h2>

          {error && (
            <div className="mb-6 p-5 bg-red-600 text-white rounded-2xl text-[12px] font-bold shadow-lg animate-pulse border-2 border-white">
              <span className="font-black uppercase block mb-1 text-[10px] opacity-80">{t.errorTitle}</span>
              {error}
              {needsVerification && (
                <button 
                  onClick={handleResendVerification}
                  className="mt-3 block w-full py-2 bg-pink-500 text-white rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-pink-600 transition-colors border border-white/20"
                >
                  {t.resendEmail}
                </button>
              )}
              <button 
                onClick={() => { setError(null); setNeedsVerification(false); setFormData(prev => ({ ...prev, password: '' })); }}
                className="mt-3 block w-full py-2 bg-white text-red-600 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-gray-100 transition-colors"
              >
                {t.tryAgain}
              </button>
            </div>
          )}

          {failedAttempts >= 3 && (
            <div className="mb-6 p-5 bg-blue-600 text-white rounded-[2rem] text-center animate-bounce border-2 border-white shadow-xl">
              <p className="text-[10px] font-black uppercase mb-3 tracking-widest">{t.tooManyAttempts}</p>
              <button 
                onClick={handleFreeLogin}
                className="w-full py-4 bg-white text-blue-600 rounded-xl font-black uppercase text-[11px] tracking-widest hover:bg-gray-100 transition-all shadow-lg"
              >
                🚀 {t.assistantMode}
              </button>
            </div>
          )}

          <div id="recaptcha-container"></div>

          {isPhoneAuth ? (
            <div className="space-y-4">
              {!confirmationResult ? (
                <form onSubmit={handleSendCode} className="space-y-4">
                  <div className="animate-slide-up">
                    <label className="block text-[10px] font-black text-gray-400 uppercase mb-1 ml-1">Lakkoofsa Bilbilaa</label>
                    <input
                      type="tel"
                      name="phone"
                      placeholder={t.phonePlaceholder}
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full bg-gray-50/50 border-2 border-gray-100 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all font-bold"
                      required
                    />
                  </div>
                  <button type="submit" disabled={isLoading} className="aura-btn w-full mt-6 shadow-2xl h-16">
                    <div className="aura-effect"></div>
                    <div className="aura-content py-5 text-base w-full h-full bg-black text-white">
                      {isLoading ? t.processing : t.sendCode}
                    </div>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyCode} className="space-y-4">
                  <div className="animate-slide-up">
                    <label className="block text-[10px] font-black text-gray-400 uppercase mb-1 ml-1">Koodii Mirkaneessaa</label>
                    <input
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder={t.codePlaceholder}
                      className="w-full bg-gray-50/50 border-2 border-gray-100 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all font-bold"
                      required
                    />
                  </div>
                  <button type="submit" disabled={isLoading} className="aura-btn w-full mt-6 shadow-2xl h-16">
                    <div className="aura-effect"></div>
                    <div className="aura-content py-5 text-base w-full h-full bg-black text-white">
                      {isLoading ? t.processing : t.verifyCode}
                    </div>
                  </button>
                </form>
              )}
              <button 
                onClick={() => { setIsPhoneAuth(false); setConfirmationResult(null); }}
                className="w-full text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-red-600 transition-all mt-4"
              >
                {t.backToEmail}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="animate-slide-up">
                  <label className="block text-[10px] font-black text-gray-400 uppercase mb-1 ml-1">{t.fullName}</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full bg-gray-50/50 border-2 border-gray-100 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all font-bold"
                    required
                  />
                </div>
              )}

              <div className="animate-slide-up">
                <label className="block text-[10px] font-black text-gray-400 uppercase mb-1 ml-1">{t.email}</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full bg-gray-50/50 border-2 border-gray-100 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-black/10 focus:border-black outline-none transition-all font-bold"
                  required
                />
              </div>

              <div className="animate-slide-up">
                <label className="block text-[10px] font-black text-gray-400 uppercase mb-1 ml-1">{t.password}</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full bg-gray-50/50 border-2 border-gray-100 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-black/10 focus:border-black outline-none transition-all font-bold"
                  required
                />
              </div>

              <button type="submit" disabled={isLoading} className="aura-btn w-full mt-6 shadow-2xl h-16">
                <div className="aura-effect"></div>
                <div className="aura-content py-5 text-base w-full h-full bg-black text-white">
                  {isLoading ? (
                      <div className="flex items-center gap-2">
                          <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>{t.processing}</span>
                      </div>
                  ) : (isLogin ? t.submitLogin : t.submitSignup)}
                </div>
              </button>
              
              {isLogin && (
                <button 
                  type="button"
                  onClick={() => setIsPhoneAuth(true)}
                  className="w-full py-4 mt-2 border-2 border-gray-100 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-gray-50 transition-all flex items-center justify-center gap-3"
                >
                  <span>📱</span> {t.phoneAuth}
                </button>
              )}
            </form>
          )}

          <div className="mt-4">
            <button 
              onClick={handleFreeLogin}
              className="w-full py-4 bg-gray-900 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-black transition-all flex items-center justify-center gap-3 group border border-white/10 shadow-xl"
            >
              <span className="text-xl group-hover:scale-125 transition-transform">🔓</span>
              {t.freeLogin}
            </button>
          </div>

          <div className="mt-8">
            <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t-2 border-gray-100"></div>
                <span className="flex-shrink-0 mx-4 text-gray-400 text-[10px] font-black uppercase tracking-widest">{t.orContinue}</span>
                <div className="flex-grow border-t-2 border-gray-100"></div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-6">
                <button onClick={() => handleSocialLogin('google')} className="flex items-center justify-center py-4 px-4 border-2 border-gray-100 rounded-2xl hover:bg-gray-50 bg-white shadow-sm transition-all hover:scale-[1.02] active:scale-95 group">
                    <svg className="w-6 h-6 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                </button>
                <button onClick={() => handleSocialLogin('facebook')} className="flex items-center justify-center py-4 px-4 border-2 border-blue-600 bg-blue-600 rounded-2xl hover:bg-blue-700 text-white shadow-sm transition-all hover:scale-[1.02] active:scale-95 group">
                    <svg className="w-6 h-6 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                </button>
            </div>
          </div>

          <div className="mt-8 text-center">
            <button onClick={() => setIsLogin(!isLogin)} className="text-[11px] text-gray-500 hover:text-red-600 font-black uppercase tracking-wider transition-all border-b-2 border-transparent hover:border-red-600">
              {isLogin ? t.switchSignup : t.switchLogin}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginOverlay;
