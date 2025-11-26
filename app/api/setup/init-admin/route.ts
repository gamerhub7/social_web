import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { hashPassword } from '@/lib/auth';
import { jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

const SETUP_KEY = process.env.SETUP_KEY || 'default-setup-key-change-this';

export async function POST(req: NextRequest) {
  try {
    const { setupKey } = await req.json();

    if (setupKey !== SETUP_KEY) {
      return jsonResponse(errorResponse('Invalid setup key'), 401);
    }

    const adminEmail = 'admin@socialconnect.local';
    const adminUsername = 'admin';
    const adminPassword = 'AdminPass123!';

    const { data: existingAdmin } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('email', adminEmail)
      .maybeSingle();

    if (existingAdmin) {
      return jsonResponse(
        successResponse(
          { message: 'Admin user already exists' },
          'Setup already completed'
        ),
        200
      );
    }

    const hashedPassword = await hashPassword(adminPassword);

    const { data: adminUser, error } = await supabaseAdmin
      .from('users')
      .insert({
        email: adminEmail,
        username: adminUsername,
        encrypted_password: hashedPassword,
        first_name: 'System',
        last_name: 'Admin',
        is_admin: true,
        email_verified: true,
        is_active: true,
      })
      .select()
      .single();

    if (error || !adminUser) {
      return jsonResponse(errorResponse('Failed to create admin user'), 500);
    }

    return jsonResponse(
      successResponse(
        {
          id: adminUser.id,
          email: adminUser.email,
          username: adminUser.username,
          message: 'Admin user created successfully',
        },
        'Admin user initialized'
      ),
      201
    );
  } catch (error: any) {
    console.error('Setup error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
