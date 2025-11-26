import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const supabaseAdmin = supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : supabase;

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          username: string;
          encrypted_password: string;
          first_name: string;
          last_name: string;
          bio: string;
          avatar_url: string | null;
          website: string | null;
          location: string | null;
          profile_visibility: 'public' | 'private' | 'followers_only';
          is_active: boolean;
          email_verified: boolean;
          verification_token: string | null;
          verification_token_expires_at: string | null;
          is_admin: boolean;
          last_login: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Row']>;
      };
      posts: {
        Row: {
          id: string;
          author_id: string;
          content: string;
          image_url: string | null;
          category: 'general' | 'announcement' | 'question';
          is_active: boolean;
          like_count: number;
          comment_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['posts']['Row'], 'id' | 'created_at' | 'updated_at' | 'like_count' | 'comment_count'>;
        Update: Partial<Database['public']['Tables']['posts']['Row']>;
      };
      follows: {
        Row: {
          id: string;
          follower_id: string;
          following_id: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['follows']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['follows']['Row']>;
      };
      likes: {
        Row: {
          id: string;
          user_id: string;
          post_id: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['likes']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['likes']['Row']>;
      };
      comments: {
        Row: {
          id: string;
          post_id: string;
          author_id: string;
          parent_comment_id: string | null;
          content: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['comments']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['comments']['Row']>;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          triggered_by_user_id: string | null;
          notification_type: 'new_follower' | 'post_liked' | 'new_comment' | 'mention';
          post_id: string | null;
          comment_id: string | null;
          content: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['notifications']['Row']>;
      };
      token_blacklist: {
        Row: {
          id: string;
          token_jti: string;
          user_id: string;
          blacklisted_at: string;
          expires_at: string;
        };
        Insert: Omit<Database['public']['Tables']['token_blacklist']['Row'], 'id' | 'blacklisted_at'>;
        Update: Partial<Database['public']['Tables']['token_blacklist']['Row']>;
      };
    };
  };
};
