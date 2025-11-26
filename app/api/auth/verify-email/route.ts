import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { errorResponse, successResponse } from '@/lib/api-response';
import { jsonResponse } from '@/lib/middleware';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token } = body;

    if (!token) {
      return jsonResponse(errorResponse('Verification token is required'), 400);
    }

    const { data: user, error: queryError } = await supabaseAdmin
      .from('users')
      .select()
      .eq('verification_token', token)
      .maybeSingle();

    if (queryError || !user) {
      return jsonResponse(errorResponse('Invalid or expired token'), 400);
    }

    const now = new Date();
    if (user.verification_token_expires_at && new Date(user.verification_token_expires_at) < now) {
      return jsonResponse(errorResponse('Token has expired'), 400);
    }

    const { error: updateError } = await supabaseAdmin
      .from('users')
      .update({
        email_verified: true,
        verification_token: null,
        verification_token_expires_at: null,
      })
      .eq('id', user.id);

    if (updateError) {
      return jsonResponse(errorResponse('Failed to verify email'), 500);
    }

    return jsonResponse(
      successResponse(
        { email: user.email },
        'Email verified successfully'
      ),
      200
    );
  } catch (error: any) {
    console.error('Email verification error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
