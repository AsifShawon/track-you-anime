-- User anime list entries
CREATE TABLE anime_list (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  mal_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  image_url TEXT,
  status TEXT CHECK (status IN ('watching', 'completed', 'planning', 'dropped')) DEFAULT 'planning',
  rating TEXT CHECK (rating IN ('masterpiece', 'great', 'good', 'decent', 'bad', NULL)),
  notes TEXT,
  episodes_watched INTEGER,
  total_episodes INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, mal_id)
);

-- User profiles for sharing
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  is_public BOOLEAN DEFAULT false,        -- Default to private for safety
  show_notes_publicly BOOLEAN DEFAULT false,  -- Notes hidden by default
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE anime_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-----------------------------------------------------------
-- ANIME_LIST POLICIES
-----------------------------------------------------------

-- Users can always view their own list
CREATE POLICY "Users can view own list" ON anime_list
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert to their own list
CREATE POLICY "Users can insert own list" ON anime_list
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own list
CREATE POLICY "Users can update own list" ON anime_list
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete from their own list
CREATE POLICY "Users can delete own list" ON anime_list
  FOR DELETE USING (auth.uid() = user_id);

-- Public can view anime list ONLY if profile is public
-- Note: This is a separate policy, SELECT policies are OR'd together
CREATE POLICY "Public can view public profiles list" ON anime_list
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = anime_list.user_id 
      AND profiles.is_public = true
    )
  );

-----------------------------------------------------------
-- PROFILES POLICIES  
-----------------------------------------------------------

-- Anyone can view profiles (needed to check username availability and public profiles)
CREATE POLICY "Profiles viewable by everyone" ON profiles 
  FOR SELECT USING (true);

-- Users can only update their own profile
CREATE POLICY "Users can update own profile" ON profiles 
  FOR UPDATE USING (auth.uid() = id);

-- Users can only insert their own profile
CREATE POLICY "Users can insert own profile" ON profiles 
  FOR INSERT WITH CHECK (auth.uid() = id);

-----------------------------------------------------------
-- HELPER FUNCTION: Check if a profile is public
-----------------------------------------------------------
CREATE OR REPLACE FUNCTION is_profile_public(profile_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = profile_user_id AND is_public = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
