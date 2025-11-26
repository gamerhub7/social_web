import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken, isTokenBlacklisted } from './auth';

export interface AuthenticatedRequest extends NextRequest {
  userId?: string;
  email?: string;
  isAdmin?: boolean;
}

export const authenticateToken = async (req: NextRequest): Promise<{
  userId?: string;
  email?: string;
  isAdmin?: boolean;
  error?: string;
}> => {
  const authHeader = req.headers.get('authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Missing or invalid authorization header' };
  }

  const token = authHeader.substring(7);
  const payload = verifyAccessToken(token);

  if (!payload) {
    return { error: 'Invalid or expired token' };
  }

  const isBlacklisted = await isTokenBlacklisted(payload.jti);
  if (isBlacklisted) {
    return { error: 'Token has been revoked' };
  }

  return {
    userId: payload.userId,
    email: payload.email,
  };
};

export const jsonResponse = (
  data: any,
  statusCode: number = 200,
  headers: Record<string, string> = {}
) => {
  return NextResponse.json(data, {
    status: statusCode,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
};
