import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import {
  hashPassword,
  validateUsername,
  validateEmail,
  validatePassword,
  generateVerificationToken,
} from '@/lib/auth';
import { errorResponse, createdResponse } from '@/lib/api-response';
import { jsonResponse } from '@/lib/middleware';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, username, password, first_name, last_name } = body;

    if (!email || !username || !password) {
      return jsonResponse(
        errorResponse('Email, username, and password are required'),
        400
      );
    }

    if (!validateEmail(email)) {
      return jsonResponse(errorResponse('Invalid email format'), 400);
    }

    if (!validateUsername(username)) {
      return jsonResponse(
        errorResponse('Username must be 3-30 characters, alphanumeric with underscores only'),
        400
      );
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return jsonResponse(
        errorResponse(passwordValidation.errors.join(', ')),
        400
      );
    }

    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .or(`email.eq.${email},username.eq.${username}`)
      .maybeSingle();

    if (existingUser) {
      return jsonResponse(
        errorResponse('Email or username already exists'),
        409
      );
    }

    const hashedPassword = await hashPassword(password);
    const { token: verificationToken, expiresAt: verificationExpiresAt } =
      generateVerificationToken();

    const { data: newUser, error: createError } = await supabaseAdmin
      .from('users')
      .insert({
        email,
        username,
        encrypted_password: hashedPassword,
        first_name: first_name || '',
        last_name: last_name || '',
        verification_token: verificationToken,
        verification_token_expires_at: verificationExpiresAt.toISOString(),
        email_verified: false,
      })
      .select()
      .single();

    if (createError || !newUser) {
      return jsonResponse(errorResponse('Failed to create user'), 500);
    }

    return jsonResponse(
      createdResponse(
        {
          id: newUser.id,
          email: newUser.email,
          username: newUser.username,
          verification_token: verificationToken,
          message: 'Registration successful. Please verify your email.',
        },
        'User registered successfully'
      ),
      201
    );
  } catch (error: any) {
    console.error('Registration error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
