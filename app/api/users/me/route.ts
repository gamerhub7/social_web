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

    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select()
      .eq('id', auth.userId)
      .single();

    if (error || !user) {
      return jsonResponse(errorResponse('User not found'), 404);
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
        profile_visibility: user.profile_visibility,
        is_admin: user.is_admin,
        followers_count: followersCount?.length || 0,
        following_count: followingCount?.length || 0,
        posts_count: postsCount?.length || 0,
        created_at: user.created_at,
      }),
      200
    );
  } catch (error: any) {
    console.error('Get profile error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const body = await req.json();
    const { first_name, last_name, bio, website, location, profile_visibility } = body;

    const updates: any = {};

    if (first_name !== undefined) updates.first_name = first_name;
    if (last_name !== undefined) updates.last_name = last_name;
    if (bio !== undefined) {
      if (bio.length > 160) {
        return jsonResponse(
          errorResponse('Bio must be 160 characters or less'),
          400
        );
      }
      updates.bio = bio;
    }
    if (website !== undefined) updates.website = website;
    if (location !== undefined) updates.location = location;
    if (profile_visibility !== undefined) {
      if (!['public', 'private', 'followers_only'].includes(profile_visibility)) {
        return jsonResponse(
          errorResponse('Invalid profile visibility'),
          400
        );
      }
      updates.profile_visibility = profile_visibility;
    }

    updates.updated_at = new Date().toISOString();

    const { data: updatedUser, error } = await supabaseAdmin
      .from('users')
      .update(updates)
      .eq('id', auth.userId)
      .select()
      .single();

    if (error || !updatedUser) {
      return jsonResponse(errorResponse('Failed to update profile'), 500);
    }

    return jsonResponse(
      successResponse({
        id: updatedUser.id,
        email: updatedUser.email,
        username: updatedUser.username,
        first_name: updatedUser.first_name,
        last_name: updatedUser.last_name,
        bio: updatedUser.bio,
        avatar_url: updatedUser.avatar_url,
        website: updatedUser.website,
        location: updatedUser.location,
        profile_visibility: updatedUser.profile_visibility,
      }),
      200
    );
  } catch (error: any) {
    console.error('Update profile error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
