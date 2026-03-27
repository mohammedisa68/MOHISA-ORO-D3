
-- DATABASE SCHEMA FOR MOHISA ORO AI (Supabase/PostgreSQL)

-- 1. PROFILES TABLE
-- Eenyummaa fi odeeffannoo bu'uuraa fayyadamaa
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users NOT NULL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT DEFAULT 'https://ui-avatars.com/api/?name=User&background=random',
  bio VARCHAR(100), -- Ibsa profile (Bio) hanga qubee 100 hin caalle
  wallet_balance DECIMAL(15,2) DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. USER_STATS TABLE
-- Tajaajila fayyadamaan tokko argate hunda lakkaa'uuf (Service storage per user)
CREATE TABLE IF NOT EXISTS public.user_stats (
  user_id UUID REFERENCES public.profiles(id) NOT NULL PRIMARY KEY,
  tts_count INTEGER DEFAULT 0,           -- Barreeffama gara sagaleetti
  stt_count INTEGER DEFAULT 0,           -- Sagalee gara barreeffamaatti
  images_count INTEGER DEFAULT 0,        -- Suuraa uumame
  videos_count INTEGER DEFAULT 0,        -- Video uumame
  audio_recorded_count INTEGER DEFAULT 0, -- Sagalee waraabame
  live_hours DECIMAL(10,2) DEFAULT 0.00,  -- Yeroo live irra turame (Sa'aatiidhaan)
  links_shared_count INTEGER DEFAULT 0,  -- Link shared ta'e
  gifts_sent INTEGER DEFAULT 0,          -- Gift denoted
  gifts_received INTEGER DEFAULT 0,      -- Gift acceptable
  gifts_bought INTEGER DEFAULT 0,        -- Gift bitame
  gifts_sold INTEGER DEFAULT 0           -- Gift gurgurame
);

-- 3. GLOBAL_STATS TABLE
-- Waliigala tajaajila appii hunda lakkaa'uuf (Total service storage)
CREATE TABLE IF NOT EXISTS public.global_stats (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  total_registered_users INTEGER DEFAULT 0,
  total_creations_count INTEGER DEFAULT 0, -- Waliigala AI creations
  total_links_shared INTEGER DEFAULT 0,
  total_live_hours DECIMAL(15,2) DEFAULT 0.00,
  total_gifts_exchanged INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. SERVICE_HISTORY TABLE
-- Seenaa tajaajilaa (View History) fayyadamaa
CREATE TABLE IF NOT EXISTS public.service_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) NOT NULL,
  service_type TEXT NOT NULL, -- 'TTS', 'STT', 'IMAGE', 'VIDEO', 'LIVE', 'GIFT', 'SHARE'
  description TEXT,           -- Ibsa tajaajilichaa
  media_url TEXT,             -- Bakka suuraa, video ykn sagaleen itti kuufame (Storage link)
  duration_minutes INTEGER,   -- Yeroo live
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. TRANSACTIONS TABLE
-- Wallet fi kaffaltii gift bituu/gurguruu
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) NOT NULL,
  target_user_id UUID REFERENCES public.profiles(id), -- Gift erguuf
  type TEXT NOT NULL,         -- 'deposit', 'gift_buy', 'gift_sell', 'gift_send', 'reward'
  amount DECIMAL(15,2) NOT NULL,
  currency TEXT DEFAULT 'ETB',
  status TEXT DEFAULT 'pending', -- 'pending', 'completed', 'failed'
  payment_method TEXT,        -- 'telebirr', 'mastercard', 'paypal', 'system'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. RLS (ROW LEVEL SECURITY)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- 7. POLICIES (Eegumsa Data)
CREATE POLICY "Users can manage their own profile" ON public.profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users can view their own stats" ON public.user_stats FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view their own history" ON public.service_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their transactions" ON public.transactions FOR ALL USING (auth.uid() = user_id);

-- 8. AUTOMATIC TRIGGERS
-- Yeroo fayyadamaan haaraan galmaa'u stats isaa create gochuuf
CREATE OR REPLACE FUNCTION public.handle_new_user_stats() 
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.user_stats (user_id) VALUES (new.id);
  UPDATE public.global_stats SET total_registered_users = total_registered_users + 1 WHERE id = 1;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user_stats();
