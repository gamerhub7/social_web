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

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    const { data: followingIds, error: followingError } = await supabaseAdmin
      .from('follows')
      .select('following_id')
      .eq('follower_id', auth.userId);

    if (followingError) {
      console.error('Error fetching following:', followingError);
      return jsonResponse(
        errorResponse('Failed to fetch following list'),
        500
      );
    }

    const followingUserIds = followingIds?.map((f: any) => f.following_id) || [];

    // If user doesn't follow anyone, return empty feed
    if (followingUserIds.length === 0) {
      return jsonResponse(
        successResponse({
          posts: [],
          pagination: {
            page,
            limit,
            total: 0,
            pages: 0,
          },
        }),
        200
      );
    }

    let query = supabaseAdmin
      .from('posts')
      .select(
        `
        id,
        content,
        image_url,
        category,
        like_count,
        comment_count,
        created_at,
        updated_at,
        author_id,
        users:author_id(id, username, avatar_url, first_name, last_name)
      `,
        { count: 'exact' }
      )
      .eq('is_active', true)
      .in('author_id', followingUserIds)
      .order('created_at', { ascending: false });

    const { data: posts, error, count } = await query.range(
      offset,
      offset + limit - 1
    );

    if (error) {
      console.error('Error fetching feed posts:', error);
      return jsonResponse(errorResponse('Failed to fetch feed'), 500);
    }

    // Optimize: Fetch all user likes in one query instead of N queries
    if (posts && posts.length > 0) {
      const postIds = posts.map(p => p.id);
      const { data: userLikes } = await supabaseAdmin
        .from('likes')
        .select('post_id')
        .eq('user_id', auth.userId)
        .in('post_id', postIds);

      const likedPostIds = new Set(userLikes?.map(l => l.post_id) || []);

      for (const post of posts) {
        (post as any).is_liked_by_user = likedPostIds.has(post.id);
      }
    }

    return jsonResponse(
      successResponse({
        posts,
        pagination: {
          page,
          limit,
          total: count || 0,
          pages: Math.ceil((count || 0) / limit),
        },
      }),
      200
    );
  } catch (error: any) {
    console.error('Get feed error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
