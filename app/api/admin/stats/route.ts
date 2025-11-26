import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const { data: adminUser } = await supabaseAdmin
      .from('users')
      .select('is_admin')
      .eq('id', auth.userId)
      .single();

    if (!adminUser?.is_admin) {
      return jsonResponse(errorResponse('Admin access required'), 403);
    }

    const { data: totalUsersCount } = await supabaseAdmin
      .from('users')
      .select('id', { count: 'exact' });

    const { data: totalPostsCount } = await supabaseAdmin
      .from('posts')
      .select('id', { count: 'exact' });

    const { data: activeToday } = await supabaseAdmin
      .from('users')
      .select('id', { count: 'exact' })
      .gte('last_login', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    const { data: activeUsers } = await supabaseAdmin
      .from('users')
      .select('id', { count: 'exact' })
      .eq('is_active', true);

    return jsonResponse(
      successResponse({
        total_users: totalUsersCount?.length || 0,
        active_users: activeUsers?.length || 0,
        total_posts: totalPostsCount?.length || 0,
        active_today: activeToday?.length || 0,
      }),
      200
    );
  } catch (error: any) {
    console.error('Get stats error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
