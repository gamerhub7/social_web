'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { EditPostDialog } from '@/components/edit-post-dialog';
import { Heart, MessageCircle, MoreHorizontal, Trash2, Pencil } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export interface Post {
    id: string;
    content: string;
    image_url: string | null;
    category: string;
    like_count: number;
    comment_count: number;
    created_at: string;
    author_id: string;
    users: {
        id: string;
        username: string;
        avatar_url: string | null;
        first_name: string;
        last_name: string;
    };
    is_liked_by_user?: boolean;
}

interface PostCardProps {
    post: Post;
    onPostDeleted?: (postId: string) => void;
}

export function PostCard({ post, onPostDeleted }: PostCardProps) {
    const { user, accessToken } = useAuth();
    const [currentPost, setCurrentPost] = useState(post);
    const [isLiked, setIsLiked] = useState(post.is_liked_by_user);
    const [likeCount, setLikeCount] = useState(post.like_count);
    const [commentCount, setCommentCount] = useState(post.comment_count);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    // Real-time subscription for likes and comments
    useEffect(() => {
        if (!accessToken) return;

        // Set auth for realtime
        supabase.realtime.setAuth(accessToken);

        // Subscribe to likes on this post
        const likesChannel = supabase
            .channel(`post-${post.id}-likes`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'likes',
                    filter: `post_id=eq.${post.id}`,
                },
                async (payload) => {
                    console.log('Like change:', payload);
                    if (payload.eventType === 'INSERT') {
                        setLikeCount((prev) => prev + 1);
                        // Check if current user liked it
                        if (user && payload.new.user_id === user.id) {
                            setIsLiked(true);
                        }
                    } else if (payload.eventType === 'DELETE') {
                        setLikeCount((prev) => Math.max(0, prev - 1));
                        // Check if current user unliked it
                        if (user && payload.old.user_id === user.id) {
                            setIsLiked(false);
                        }
                    }
                }
            )
            .subscribe();

        // Subscribe to comments on this post
        const commentsChannel = supabase
            .channel(`post-${post.id}-comments`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'comments',
                    filter: `post_id=eq.${post.id}`,
                },
                (payload) => {
                    console.log('Comment change:', payload);
                    if (payload.eventType === 'INSERT') {
                        setCommentCount((prev) => prev + 1);
                    } else if (payload.eventType === 'DELETE') {
                        setCommentCount((prev) => Math.max(0, prev - 1));
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(likesChannel);
            supabase.removeChannel(commentsChannel);
        };
    }, [post.id, accessToken, user]);

    const handleLike = async () => {
        if (!user || !accessToken) return;

        // Optimistic update
        const newIsLiked = !isLiked;
        setIsLiked(newIsLiked);
        setLikeCount((prev) => (newIsLiked ? prev + 1 : prev - 1));

        try {
            const response = await fetch(`/api/posts/${currentPost.id}/like`, {
                method: newIsLiked ? 'POST' : 'DELETE',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                },
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to update like');
            }
        } catch (error: any) {
            console.error('Error toggling like:', error);
            // Revert optimistic update
            setIsLiked(!newIsLiked);
            setLikeCount((prev) => (newIsLiked ? prev - 1 : prev + 1));
            toast.error(error.message || 'Failed to update like');
        }
    };

    const handleDelete = async () => {
        if (!user || !accessToken) return;

        if (!confirm('Are you sure you want to delete this post?')) return;

        try {
            setIsDeleting(true);
            const response = await fetch(`/api/posts/${currentPost.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                },
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to delete post');
            }

            toast.success('Post deleted');
            if (onPostDeleted) {
                onPostDeleted(currentPost.id);
            }
        } catch (error: any) {
            console.error('Error deleting post:', error);
            toast.error(error.message || 'Failed to delete post');
        } finally {
            setIsDeleting(false);
        }
    };

    const handlePostUpdated = (updatedPost: Post) => {
        // Preserve the user object and liked state as the API might not return them fully populated or we want to keep current state
        setCurrentPost({
            ...updatedPost,
            users: currentPost.users,
            is_liked_by_user: isLiked
        });
    };

    const isAuthor = user?.id === currentPost.author_id;
    const isAdmin = user?.is_admin;

    return (
        <div className="border rounded-lg p-4 space-y-4 bg-card">
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                    <Link href={`/dashboard/users/${currentPost.author_id}`}>
                        <Avatar>
                            <AvatarImage src={currentPost.users.avatar_url || undefined} />
                            <AvatarFallback>
                                {currentPost.users.username.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                    </Link>
                    <div>
                        <Link
                            href={`/dashboard/users/${currentPost.author_id}`}
                            className="font-semibold hover:underline"
                        >
                            {currentPost.users.first_name} {currentPost.users.last_name}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                            @{currentPost.users.username} ·{' '}
                            {formatDistanceToNow(new Date(currentPost.created_at), { addSuffix: true })}
                        </p>
                    </div>
                </div>

                {(isAuthor || isAdmin) && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {isAuthor && (
                                <DropdownMenuItem onClick={() => setIsEditing(true)}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit Post
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={handleDelete}
                                disabled={isDeleting}
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Post
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>

            <div className="space-y-2">
                <p className="whitespace-pre-wrap">{currentPost.content}</p>
                {currentPost.image_url && (
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
                        <Image
                            src={currentPost.image_url}
                            alt="Post image"
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                    </div>
                )}
            </div>

            <div className="flex items-center gap-4 pt-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className={`gap-2 ${isLiked ? 'text-red-500 hover:text-red-600' : ''}`}
                    onClick={handleLike}
                >
                    <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                    {likeCount}
                </Button>
                <Link href={`/dashboard/posts/${currentPost.id}`}>
                    <Button variant="ghost" size="sm" className="gap-2">
                        <MessageCircle className="h-4 w-4" />
                        {commentCount}
                    </Button>
                </Link>
            </div>

            <EditPostDialog
                post={currentPost}
                open={isEditing}
                onOpenChangeAction={setIsEditing}
                onPostUpdatedAction={handlePostUpdated}
            />
        </div>
    );
}
