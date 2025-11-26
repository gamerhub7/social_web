import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse, createdResponse } from '@/lib/api-response';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const { id: postId } = params;

    const { data: post } = await supabaseAdmin
      .from('posts')
      .select('id, author_id, like_count')
      .eq('id', postId)
      .maybeSingle();

    if (!post) {
      return jsonResponse(errorResponse('Post not found'), 404);
    }

    const { data: existingLike } = await supabaseAdmin
      .from('likes')
      .select('id')
      .eq('user_id', auth.userId)
      .eq('post_id', postId)
      .maybeSingle();

    if (existingLike) {
      return jsonResponse(
        errorResponse('You have already liked this post'),
        400
      );
    }

    const { error: likeError } = await supabaseAdmin
      .from('likes')
      .insert({
        user_id: auth.userId,
        post_id: postId,
      });

    if (likeError) {
      return jsonResponse(errorResponse('Failed to like post'), 500);
    }

    const likeCount = (post as any).like_count || 0;
    await supabaseAdmin
      .from('posts')
      .update({ like_count: likeCount + 1 })
      .eq('id', postId);

    if (post.author_id !== auth.userId) {
      await supabaseAdmin
        .from('notifications')
        .insert({
          user_id: post.author_id,
          triggered_by_user_id: auth.userId,
          notification_type: 'post_liked',
          post_id: postId,
          content: `Liked your post`,
        });
    }

    return jsonResponse(
      createdResponse(null, 'Post liked successfully'),
      201
    );
  } catch (error: any) {
    console.error('Like post error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const { id: postId } = params;

    const { data: post } = await supabaseAdmin
      .from('posts')
      .select('like_count')
      .eq('id', postId)
      .maybeSingle();

    if (!post) {
      return jsonResponse(errorResponse('Post not found'), 404);
    }

    const { error: deleteError } = await supabaseAdmin
      .from('likes')
      .delete()
      .eq('user_id', auth.userId)
      .eq('post_id', postId);

    if (deleteError) {
      return jsonResponse(errorResponse('Failed to unlike post'), 500);
    }

    const likeCount = (post as any).like_count || 0;
    await supabaseAdmin
      .from('posts')
      .update({ like_count: Math.max(0, likeCount - 1) })
      .eq('id', postId);

    return jsonResponse(
      successResponse(null, 'Post unliked successfully'),
      200
    );
  } catch (error: any) {
    console.error('Unlike post error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
