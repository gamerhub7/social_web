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

    const { data: post, error } = await supabaseAdmin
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
      `
      )
      .eq('id', id)
      .eq('is_active', true)
      .single();

    if (error || !post) {
      return jsonResponse(errorResponse('Post not found'), 404);
    }

    return jsonResponse(successResponse(post), 200);
  } catch (error: any) {
    console.error('Get post error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const { id } = params;
    const body = await req.json();
    const { content, category, image_url } = body;

    const { data: post, error: getError } = await supabaseAdmin
      .from('posts')
      .select()
      .eq('id', id)
      .single();

    if (getError || !post) {
      return jsonResponse(errorResponse('Post not found'), 404);
    }

    if (post.author_id !== auth.userId) {
      return jsonResponse(
        errorResponse('You can only edit your own posts'),
        403
      );
    }

    const updates: any = { updated_at: new Date().toISOString() };

    if (content !== undefined) {
      if (content.length > 280) {
        return jsonResponse(
          errorResponse('Content must be 280 characters or less'),
          400
        );
      }
      updates.content = content;
    }

    if (category !== undefined) {
      const validCategories = ['general', 'announcement', 'question'];
      if (!validCategories.includes(category)) {
        return jsonResponse(errorResponse('Invalid category'), 400);
      }
      updates.category = category;
    }

    if (image_url !== undefined) {
      updates.image_url = image_url || null;
    }

    const { data: updatedPost, error: updateError } = await supabaseAdmin
      .from('posts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (updateError || !updatedPost) {
      return jsonResponse(errorResponse('Failed to update post'), 500);
    }

    return jsonResponse(successResponse(updatedPost), 200);
  } catch (error: any) {
    console.error('Update post error:', error);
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

    const { id } = params;

    const { data: post, error: getError } = await supabaseAdmin
      .from('posts')
      .select()
      .eq('id', id)
      .single();

    if (getError || !post) {
      return jsonResponse(errorResponse('Post not found'), 404);
    }

    const { data: user } = await supabaseAdmin
      .from('users')
      .select('is_admin')
      .eq('id', auth.userId)
      .single();

    if (post.author_id !== auth.userId && !user?.is_admin) {
      return jsonResponse(
        errorResponse('You do not have permission to delete this post'),
        403
      );
    }

    const { error: deleteError } = await supabaseAdmin
      .from('posts')
      .delete()
      .eq('id', id);

    if (deleteError) {
      return jsonResponse(errorResponse('Failed to delete post'), 500);
    }

    return jsonResponse(successResponse(null, 'Post deleted successfully'), 200);
  } catch (error: any) {
    console.error('Delete post error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
