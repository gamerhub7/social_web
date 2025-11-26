import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select()
      .eq('id', id)
      .single();

    if (error || !user) {
      return jsonResponse(errorResponse('User not found'), 404);
    }

    if (user.profile_visibility === 'private') {
      return jsonResponse(
        errorResponse('This profile is private'),
        403
      );
    }

    let isFollowing = false;
    const auth = await authenticateToken(req);

    if (auth.userId) {
      const { data: followData } = await supabaseAdmin
        .from('follows')
        .select('id')
        .eq('follower_id', auth.userId)
        .eq('following_id', user.id)
        .maybeSingle();

      isFollowing = !!followData;
    }

    const { data: followersCount } = await supabaseAdmin
      .from('follows')
      .select('id', { count: 'exact' })
      .eq('following_id', user.id);

    const { data: followingCount } = await supabaseAdmin
      .from('follows')
      .select('id', { count: 'exact' })
      .eq('follower_id', user.id);

    const { data: postsCount } = await supabaseAdmin
      .from('posts')
      .select('id', { count: 'exact' })
      .eq('author_id', user.id);

    return jsonResponse(
      successResponse({
        id: user.id,
        email: user.email,
        username: user.username,
        first_name: user.first_name,
        last_name: user.last_name,
        bio: user.bio,
        avatar_url: user.avatar_url,
        website: user.website,
        location: user.location,
        followers_count: followersCount?.length || 0,
        following_count: followingCount?.length || 0,
        posts_count: postsCount?.length || 0,
        created_at: user.created_at,
        is_following: isFollowing,
      }),
      200
    );
  } catch (error: any) {
    console.error('Get user error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
