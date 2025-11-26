import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { supabase, supabaseAdmin } from './supabase';

const JWT_SECRET = process.env.SUPABASE_JWT_SECRET || process.env.JWT_SECRET || 'your-secret-key-change-this';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-change-this';
const JWT_EXPIRES_IN = '15m';
const JWT_REFRESH_EXPIRES_IN = '7d';

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface JwtPayload {
  userId: string;
  sub: string; // Standard claim for user ID
  email: string;
  role: string; // Required for Supabase RLS
  jti: string;
  iat?: number;
  exp?: number;
}

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const comparePasswords = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const generateTokens = (userId: string, email: string): AuthToken => {
  const jti = `${userId}-${Date.now()}`;

  const accessToken = jwt.sign(
    {
      userId,
      sub: userId, // Required for auth.uid()
      email,
      role: 'authenticated', // Required for RLS
      jti
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { userId, sub: userId, email, role: 'authenticated', jti },
    JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  );

  return {
    accessToken,
    refreshToken,
    expiresIn: JWT_EXPIRES_IN,
  };
};

export const verifyAccessToken = (token: string): JwtPayload | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch (error) {
    return null;
  }
};

export const verifyRefreshToken = (token: string): JwtPayload | null => {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET) as JwtPayload;
  } catch (error) {
    return null;
  }
};

export const generateVerificationToken = (): { token: string; expiresAt: Date } => {
  const token = Math.random().toString(36).substring(2, 15);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return { token, expiresAt };
};

export const generatePasswordResetToken = (): { token: string; expiresAt: Date } => {
  const token = Math.random().toString(36).substring(2, 15);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  return { token, expiresAt };
};

export const blacklistToken = async (userId: string, jti: string, expiresAt: Date) => {
  const { error } = await supabaseAdmin
    .from('token_blacklist')
    .insert({
      token_jti: jti,
      user_id: userId,
      expires_at: expiresAt.toISOString(),
    });

  if (error) {
    console.error('Error blacklisting token:', error);
    throw error;
  }
};

export const isTokenBlacklisted = async (jti: string): Promise<boolean> => {
  const { data, error } = await supabaseAdmin
    .from('token_blacklist')
    .select('id')
    .eq('token_jti', jti)
    .maybeSingle();

  if (error) {
    console.error('Error checking token blacklist:', error);
    return false;
  }

  return !!data;
};

export const validateUsername = (username: string): boolean => {
  const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
  return usernameRegex.test(username);
};

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};
