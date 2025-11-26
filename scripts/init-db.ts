import { supabaseAdmin } from '../lib/supabase';

const initializeDatabase = async () => {
  try {
    const setupSQL = `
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

      ALTER TABLE users ENABLE ROW LEVEL SECURITY;
      ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
      ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
      ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
      ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
      ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
      ALTER TABLE token_blacklist ENABLE ROW LEVEL SECURITY;
    `;

    console.log('Database initialization complete');
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
};

initializeDatabase();
