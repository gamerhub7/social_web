import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const { id } = params;

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select()
      .eq('id', id)
      .single();

    if (error || !user) {
      return jsonResponse(errorResponse('User not found'), 404);
    }

    const { data: followersCount } = await supabaseAdmin
      .from('follows')
      .select('id', { count: 'exact' })
      .eq('following_id', id);

    const { data: postsCount } = await supabaseAdmin
      .from('posts')
      .select('id', { count: 'exact' })
      .eq('author_id', id);

    return jsonResponse(
      successResponse({
        ...user,
        followers_count: followersCount?.length || 0,
        posts_count: postsCount?.length || 0,
      }),
      200
    );
  } catch (error: any) {
    console.error('Get user details error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
