'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Loader2, MapPin, Link as LinkIcon, Calendar } from 'lucide-react';
import { PostCard, Post } from '@/components/post-card';
import { format } from 'date-fns';

interface UserProfile {
    id: string;
    username: string;
    first_name: string;
    last_name: string;
    bio: string;
    avatar_url: string | null;
    website: string;
    location: string;
    followers_count: number;
    following_count: number;
    posts_count: number;
    created_at: string;
    is_following?: boolean;
}

export default function UserProfilePage({ params }: { params: { id: string } }) {
    const { accessToken, user: currentUser } = useAuth();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [isFollowLoading, setIsFollowLoading] = useState(false);

    useEffect(() => {
        fetchProfile();
        fetchUserPosts();
    }, [params.id, accessToken]);

    const fetchProfile = async () => {
        if (!accessToken) return;
        try {
            const response = await fetch(`/api/users/${params.id}`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            const data = await response.json();
            if (response.ok) {
                setProfile(data.data);
                setIsFollowing(!!data.data.is_following);
            } else {
                toast.error(data.error || 'Failed to load profile');
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    };

    const fetchUserPosts = async () => {
        if (!accessToken) return;
        try {
            const response = await fetch(`/api/posts?author_id=${params.id}`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            const data = await response.json();
            if (response.ok) {
                setPosts(data.data.posts || []);
            }
        } catch (error) {
            console.error('Error fetching posts:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFollow = async () => {
        if (!accessToken) return;
        setIsFollowLoading(true);
        try {
            const response = await fetch(`/api/users/${params.id}/follow`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${accessToken}` },
            });

            const data = await response.json();

            if (response.ok) {
                setIsFollowing(!isFollowing);
                // Update follower count locally
                if (profile) {
                    setProfile({
                        ...profile,
                        followers_count: isFollowing
                            ? profile.followers_count - 1
                            : profile.followers_count + 1
                    });
                }
                toast.success(isFollowing ? 'Unfollowed successfully' : 'Followed successfully');
            } else {
                toast.error(data.error || 'Failed to update follow status');
            }
        } catch (error) {
            console.error('Error updating follow status:', error);
            toast.error('Something went wrong');
        } finally {
            setIsFollowLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
        );
    }

    if (!profile) {
        return (
            <Card className="p-12 text-center">
                <p className="text-muted-foreground">User not found</p>
            </Card>
        );
    }

    return (
        <div className="space-y-6 max-w-2xl mx-auto">
            <Card className="p-6">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-20 w-20">
                            <AvatarImage src={profile.avatar_url || undefined} />
                            <AvatarFallback className="text-xl">
                                {profile.username.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <h1 className="text-2xl font-bold">
                                {profile.first_name} {profile.last_name}
                            </h1>
                            <p className="text-muted-foreground">@{profile.username}</p>
                        </div>
                    </div>
                    {currentUser?.id !== profile.id && (
                        <Button onClick={handleFollow}>
                            {isFollowing ? 'Unfollow' : 'Follow'}
                        </Button>
                    )}
                </div>

                <div className="mt-4 space-y-2">
                    {profile.bio && <p>{profile.bio}</p>}
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        {profile.location && (
                            <div className="flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {profile.location}
                            </div>
                        )}
                        {profile.website && (
                            <div className="flex items-center gap-1">
                                <LinkIcon className="h-4 w-4" />
                                <a href={profile.website} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                    {profile.website}
                                </a>
                            </div>
                        )}
                        <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Joined {format(new Date(profile.created_at), 'MMMM yyyy')}
                        </div>
                    </div>
                </div>

                <div className="mt-6 flex gap-6 text-sm">
                    <div>
                        <span className="font-bold">{profile.posts_count}</span> posts
                    </div>
                    <div>
                        <span className="font-bold">{profile.followers_count}</span> followers
                    </div>
                    <div>
                        <span className="font-bold">{profile.following_count}</span> following
                    </div>
                </div>
            </Card>

            <div className="space-y-4">
                <h2 className="text-xl font-semibold">Posts</h2>
                {posts.length === 0 ? (
                    <Card className="p-8 text-center">
                        <p className="text-muted-foreground">No posts yet</p>
                    </Card>
                ) : (
                    posts.map((post) => (
                        <PostCard
                            key={post.id}
                            post={post}
                            onPostDeleted={(postId) => {
                                setPosts(posts.filter(p => p.id !== postId));
                            }}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
