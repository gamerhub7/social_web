'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { PostCard, Post } from '@/components/post-card';
import { CreatePostForm } from '@/components/create-post-form';

export default function PostsPage() {
  const { user, accessToken } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);

  useEffect(() => {
    if (user) {
      fetchUserPosts();
    }
  }, [user, accessToken]);

  const fetchUserPosts = async () => {
    if (!accessToken || !user) return;
    setIsLoadingPosts(true);

    try {
      const response = await fetch(`/api/posts?author_id=${user.id}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();
      if (response.ok) {
        setPosts(data.data.posts || []);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
      toast.error('Failed to load posts');
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">My Posts</h1>
        <p className="text-muted-foreground">
          Manage your posts and share new content.
        </p>
      </div>

      <CreatePostForm onPostCreated={fetchUserPosts} />

      {isLoadingPosts ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : posts.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">
            You haven't posted anything yet.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onPostDeleted={handlePostDeleted}
            />
          ))}
        </div>
      )}
    </div>
  );
}
