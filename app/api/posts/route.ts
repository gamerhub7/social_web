import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse, createdResponse } from '@/lib/api-response';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    const authorId = searchParams.get('author_id');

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
      .eq('is_active', true);

    if (authorId) {
      query = query.eq('author_id', authorId);
    }

    const { data: posts, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return jsonResponse(errorResponse('Failed to fetch posts'), 500);
    }

    // Check for likes if user is authenticated
    const auth = await authenticateToken(req);
    if (!auth.error && auth.userId && posts && posts.length > 0) {
      // Optimize: Fetch all user likes in one query instead of N queries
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
    console.error('Fetch posts error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const body = await req.json();
    const { content, image_url, category } = body;

    console.log('Creating post:', { authorId: auth.userId, content, image_url, category });

    if (!content || content.trim().length === 0) {
      return jsonResponse(errorResponse('Content is required'), 400);
    }

    if (content.length > 280) {
      return jsonResponse(
        errorResponse('Content must be 280 characters or less'),
        400
      );
    }

    const validCategories = ['general', 'announcement', 'question'];
    if (category && !validCategories.includes(category)) {
      return jsonResponse(errorResponse('Invalid category'), 400);
    }

    const { data: newPost, error } = await supabaseAdmin
      .from('posts')
      .insert({
        author_id: auth.userId,
        content,
        image_url: image_url || null,
        category: category || 'general',
      })
      .select()
      .single();

    if (error || !newPost) {
      return jsonResponse(errorResponse('Failed to create post'), 500);
    }

    return jsonResponse(
      createdResponse(
        {
          id: newPost.id,
          content: newPost.content,
          image_url: newPost.image_url,
          category: newPost.category,
          like_count: newPost.like_count,
          comment_count: newPost.comment_count,
          created_at: newPost.created_at,
        },
        'Post created successfully'
      ),
      201
    );
  } catch (error: any) {
    console.error('Create post error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
