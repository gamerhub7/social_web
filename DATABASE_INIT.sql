-- Fixed full DATABASE_INIT.sql
-- Run the entire file at once in Supabase SQL Editor

-- 1) extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2) tables
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  username text UNIQUE NOT NULL,
  encrypted_password text NOT NULL,
  first_name text DEFAULT '',
  last_name text DEFAULT '',
  bio text DEFAULT '' CHECK (length(bio) <= 160),
  avatar_url text,
  website text,
  location text,
  profile_visibility text DEFAULT 'public' CHECK (profile_visibility IN ('public', 'private', 'followers_only')),
  is_active boolean DEFAULT true,
  email_verified boolean DEFAULT false,
  verification_token text,
  verification_token_expires_at timestamptz,
  is_admin boolean DEFAULT false,
  last_login timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (length(content) <= 280),
  image_url text,
  category text DEFAULT 'general' CHECK (category IN ('general', 'announcement', 'question')),
  is_active boolean DEFAULT true,
  like_count integer DEFAULT 0,
  comment_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

CREATE TABLE IF NOT EXISTS likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, post_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_comment_id uuid REFERENCES comments(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (length(content) <= 280),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  triggered_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  notification_type text NOT NULL CHECK (notification_type IN ('new_follower', 'post_liked', 'new_comment', 'mention')),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES comments(id) ON DELETE CASCADE,
  content text,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS token_blacklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_jti text UNIQUE NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blacklisted_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL
);

-- 3) indexes
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following_id ON follows(following_id);
CREATE INDEX IF NOT EXISTS idx_likes_post_id ON likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_user_id ON likes(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_author_id ON comments(author_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent_comment_id ON comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_token_blacklist_expires_at ON token_blacklist(expires_at);

-- 4) helper function to check admin status
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM users u
    WHERE u.id = auth.uid()::uuid AND u.is_admin = true
  );
$$;

-- 5) trigger to update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_users') THEN
    CREATE TRIGGER set_updated_at_users BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_posts') THEN
    CREATE TRIGGER set_updated_at_posts BEFORE UPDATE ON posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_comments') THEN
    CREATE TRIGGER set_updated_at_comments BEFORE UPDATE ON comments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 6) enable RLS (after tables exist)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE token_blacklist ENABLE ROW LEVEL SECURITY;

-- 7) DROP problematic policies if they exist (safe now because tables exist)
DO $$
BEGIN
  -- users
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can read public profiles' AND tablename = 'users') THEN
    EXECUTE 'DROP POLICY "Users can read public profiles" ON users';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update their own profile' AND tablename = 'users') THEN
    EXECUTE 'DROP POLICY "Users can update their own profile" ON users';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Admins can read all profiles' AND tablename = 'users') THEN
    EXECUTE 'DROP POLICY "Admins can read all profiles" ON users';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Admins can update any user' AND tablename = 'users') THEN
    EXECUTE 'DROP POLICY "Admins can update any user" ON users';
  END IF;

  -- posts
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view posts from visible profiles' AND tablename = 'posts') THEN
    EXECUTE 'DROP POLICY "Users can view posts from visible profiles" ON posts';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can create posts' AND tablename = 'posts') THEN
    EXECUTE 'DROP POLICY "Users can create posts" ON posts';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update their own posts' AND tablename = 'posts') THEN
    EXECUTE 'DROP POLICY "Users can update their own posts" ON posts';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can delete their own posts' AND tablename = 'posts') THEN
    EXECUTE 'DROP POLICY "Users can delete their own posts" ON posts';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Admins can delete any post' AND tablename = 'posts') THEN
    EXECUTE 'DROP POLICY "Admins can delete any post" ON posts';
  END IF;

  -- follows
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can manage follows' AND tablename = 'follows') THEN
    EXECUTE 'DROP POLICY "Users can manage follows" ON follows';
  END IF;

  -- likes
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can like posts' AND tablename = 'likes') THEN
    EXECUTE 'DROP POLICY "Users can like posts" ON likes';
  END IF;

  -- comments
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can comment on posts' AND tablename = 'comments') THEN
    EXECUTE 'DROP POLICY "Users can comment on posts" ON comments';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update their own comments' AND tablename = 'comments') THEN
    EXECUTE 'DROP POLICY "Users can update their own comments" ON comments';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can delete their own comments' AND tablename = 'comments') THEN
    EXECUTE 'DROP POLICY "Users can delete their own comments" ON comments';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view comments on visible posts' AND tablename = 'comments') THEN
    EXECUTE 'DROP POLICY "Users can view comments on visible posts" ON comments';
  END IF;

  -- notifications
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can read their own notifications' AND tablename = 'notifications') THEN
    EXECUTE 'DROP POLICY "Users can read their own notifications" ON notifications';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'System can manage notifications' AND tablename = 'notifications') THEN
    EXECUTE 'DROP POLICY "System can manage notifications" ON notifications';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update their notification read state' AND tablename = 'notifications') THEN
    EXECUTE 'DROP POLICY "Users can update their notification read state" ON notifications';
  END IF;

  -- token_blacklist
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can only manage their own token blacklist' AND tablename = 'token_blacklist') THEN
    EXECUTE 'DROP POLICY "Users can only manage their own token blacklist" ON token_blacklist';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert their own token blacklist entries' AND tablename = 'token_blacklist') THEN
    EXECUTE 'DROP POLICY "Users can insert their own token blacklist entries" ON token_blacklist';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can delete their own token blacklist entries' AND tablename = 'token_blacklist') THEN
    EXECUTE 'DROP POLICY "Users can delete their own token blacklist entries" ON token_blacklist';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Admins can manage token blacklist' AND tablename = 'token_blacklist') THEN
    EXECUTE 'DROP POLICY "Admins can manage token blacklist" ON token_blacklist';
  END IF;

END;
$$ LANGUAGE plpgsql;

-- 8) CREATE policies (after drops)
CREATE POLICY "Users can read public profiles"
  ON users FOR SELECT
  USING (
    profile_visibility = 'public'
    OR auth.uid() = id
    OR public.is_current_user_admin()
  );

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can read all profiles"
  ON users FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.is_current_user_admin()
  );

CREATE POLICY "Admins can update any user"
  ON users FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id
    OR public.is_current_user_admin()
  )
  WITH CHECK (
    auth.uid() = id
    OR public.is_current_user_admin()
  );

CREATE POLICY "Users can view posts from visible profiles"
  ON posts FOR SELECT
  USING (
    author_id IN (
      SELECT id FROM users WHERE profile_visibility = 'public'
    )
    OR auth.uid() = author_id
    OR public.is_current_user_admin()
  );

CREATE POLICY "Users can create posts"
  ON posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update their own posts"
  ON posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can delete their own posts"
  ON posts FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

CREATE POLICY "Admins can delete any post"
  ON posts FOR DELETE
  TO authenticated
  USING (
    auth.uid() = author_id
    OR public.is_current_user_admin()
  );

CREATE POLICY "Users can manage follows"
  ON follows FOR ALL
  TO authenticated
  USING (auth.uid() = follower_id)
  WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can like posts"
  ON likes FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can comment on posts"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update their own comments"
  ON comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can delete their own comments"
  ON comments FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

CREATE POLICY "Users can view comments on visible posts"
  ON comments FOR SELECT
  USING (
    post_id IN (
      SELECT id FROM posts
      WHERE author_id IN (SELECT id FROM users WHERE profile_visibility = 'public')
      OR auth.uid() = author_id
    )
    OR auth.uid() = author_id
    OR public.is_current_user_admin()
  );

CREATE POLICY "Users can read their own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "System can manage notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their notification read state"
  ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can only manage their own token blacklist"
  ON token_blacklist FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own token blacklist entries"
  ON token_blacklist FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own token blacklist entries"
  ON token_blacklist FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage token blacklist"
  ON token_blacklist FOR ALL
  TO authenticated
  USING (auth.uid() = user_id OR public.is_current_user_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_current_user_admin());

-- End of script
