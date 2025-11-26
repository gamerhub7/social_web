'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PostCard, Post } from '@/components/post-card';
import { CommentList, Comment } from '@/components/comment-list';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth-context';

export default function PostPage() {
    const params = useParams();
    const router = useRouter();
    const { accessToken } = useAuth();
    const [post, setPost] = useState<Post | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchPostAndComments = async () => {
            try {
                // Fetch Post
                const postRes = await fetch(`/api/posts/${params.id}`, {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
                });
                const postData = await postRes.json();

                if (!postRes.ok) throw new Error(postData.error || 'Failed to fetch post');
                setPost(postData.data);

                // Fetch Comments
                const commentsRes = await fetch(`/api/posts/${params.id}/comments`, {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
                });
                const commentsData = await commentsRes.json();

                if (!commentsRes.ok) throw new Error(commentsData.error || 'Failed to fetch comments');
                setComments(commentsData.data.comments);

            } catch (error: any) {
                console.error('Error fetching post:', error);
                toast.error('Failed to load post');
                router.push('/dashboard');
            } finally {
                setIsLoading(false);
            }
        };

        if (params.id) {
            fetchPostAndComments();
        }
    }, [params.id, accessToken, router]);

    const handleCommentAdded = (newComment: Comment) => {
        setComments((prev) => [...prev, newComment]);
        if (post) {
            setPost({ ...post, comment_count: post.comment_count + 1 });
        }
    };

    const handleCommentDeleted = (commentId: string) => {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        if (post) {
            setPost({ ...post, comment_count: Math.max(0, post.comment_count - 1) });
        }
    };

    const handlePostDeleted = () => {
        router.push('/dashboard');
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[50vh]">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (!post) return null;

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <Button variant="ghost" onClick={() => router.back()} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
            </Button>

            <PostCard post={post} onPostDeleted={handlePostDeleted} />

            <div className="space-y-4">
                <h3 className="text-lg font-semibold">Comments ({comments.length})</h3>
                <CommentList
                    postId={post.id}
                    comments={comments}
                    onCommentAddedAction={handleCommentAdded}
                    onCommentDeletedAction={handleCommentDeleted}
                    postAuthorId={post.author_id}
                />
            </div>
        </div>
    );
}
