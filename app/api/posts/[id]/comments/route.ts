
import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse, createdResponse } from '@/lib/api-response';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // Comments are public, no auth required for viewing
    const { data: comments, error, count } = await supabaseAdmin
      .from('comments')
      .select(
        `
        id,
        content,
        created_at,
        updated_at,
        author_id,
        users:author_id(id, username, avatar_url, first_name, last_name)
      `,
        { count: 'exact' }
      )
      .eq('post_id', id)
      .order('created_at', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Supabase error fetching comments:', error);
      return jsonResponse(errorResponse('Failed to fetch comments'), 500);
    }

    return jsonResponse(
      successResponse({
        comments,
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
    console.error('Fetch comments error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}

export async function POST(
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
    const { content } = body;

    if (!content || content.trim().length === 0) {
      return jsonResponse(errorResponse('Content is required'), 400);
    }

    if (content.length > 500) {
      return jsonResponse(
        errorResponse('Content must be 500 characters or less'),
        400
      );
    }

    // Verify post exists
    const { data: post, error: postError } = await supabaseAdmin
      .from('posts')
      .select('id')
      .eq('id', id)
      .single();

    if (postError || !post) {
      return jsonResponse(errorResponse('Post not found'), 404);
    }

    const { data: newComment, error } = await supabaseAdmin
      .from('comments')
      .insert({
        post_id: id,
        author_id: auth.userId,
        content,
      })
      .select(
        `
        id,
        content,
        created_at,
        updated_at,
        author_id,
        users:author_id(id, username, avatar_url, first_name, last_name)
      `
      )
      .single();

    if (error || !newComment) {
      return jsonResponse(errorResponse('Failed to create comment'), 500);
    }

    // Create notification for post author (if not self)
    // We need to fetch post author first, but we only fetched ID above.
    // Let's fetch author_id too.
    const { data: postWithAuthor } = await supabaseAdmin
      .from('posts')
      .select('author_id')
      .eq('id', id)
      .single();

    if (postWithAuthor && postWithAuthor.author_id !== auth.userId) {
      await supabaseAdmin.from('notifications').insert({
        user_id: postWithAuthor.author_id,
        triggered_by_user_id: auth.userId,
        notification_type: 'new_comment',
        post_id: id,
        comment_id: newComment.id,
        content: content.substring(0, 50) + (content.length > 50 ? '...' : '')
      });
    }

    return jsonResponse(
      createdResponse(newComment, 'Comment created successfully'),
      201
    );
  } catch (error: any) {
    console.error('Create comment error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
