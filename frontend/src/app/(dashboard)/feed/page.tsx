'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { socialApi } from '@/lib/api';
import { Post, PostComment } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getSocket } from '@/lib/socket';
import { Heart, MessageCircle, Trash2, Send, Image as ImageIcon, X } from 'lucide-react';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function Avatar({ username, avatar, size = 'md' }: { username?: string; avatar?: string | null; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'sm' ? 'w-7 h-7 text-xs' : size === 'lg' ? 'w-12 h-12 text-base' : 'w-10 h-10 text-sm';
  if (avatar) return <img src={avatar.startsWith('http') ? avatar : `${BASE_URL}${avatar}`} className={`${cls} rounded-full object-cover flex-shrink-0`} alt={username} />;
  return (
    <div className={`${cls} rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold flex-shrink-0`}>
      {username?.[0]?.toUpperCase()}
    </div>
  );
}

function CommentSection({ post }: { post: Post }) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);

  const { data: comments } = useQuery({
    queryKey: ['comments', post.id],
    queryFn: () => socialApi.comments(post.id),
    enabled: open,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const addMutation = useMutation({
    mutationFn: () => socialApi.addComment(post.id, text.trim()),
    onSuccess: () => {
      // Socket broadcasts to everyone including sender — let it update the cache.
      // Only clear the input here to avoid double-add.
      setText('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => socialApi.deleteComment(post.id, commentId),
    onSuccess: (_data, commentId) => {
      queryClient.setQueryData<PostComment[]>(['comments', post.id], (old) => old?.filter((c) => c.id !== commentId) ?? []);
      queryClient.setQueryData<Post[]>(['posts'], (old) =>
        old?.map((p) => p.id === post.id ? { ...p, comment_count: Math.max(0, p.comment_count - 1) } : p) ?? []
      );
    },
  });

  return (
    <div className="border-t">
      <button
        className="w-full text-left px-4 py-2 text-sm text-muted-foreground hover:bg-muted/50 flex items-center gap-2"
        onClick={() => setOpen(!open)}
      >
        <MessageCircle className="h-4 w-4" />
        {post.comment_count} comment{post.comment_count !== 1 ? 's' : ''}
      </button>
      {open && (
        <div className="px-4 pb-3 space-y-3">
          {(comments ?? []).map((c) => (
            <div key={c.id} className="flex gap-2 items-start">
              <Avatar username={c.author_username} avatar={c.author_avatar} size="sm" />
              <div className="flex-1 bg-muted rounded-lg px-3 py-2 text-sm">
                <span className="font-medium mr-2">@{c.author_username}</span>
                {c.content}
              </div>
              {c.user_id === user?.id && (
                <button onClick={() => deleteMutation.mutate(c.id)} className="text-muted-foreground hover:text-destructive mt-1.5">
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
          <div className="flex gap-2 items-center">
            <Avatar username={user?.username} avatar={user?.avatar_url} size="sm" />
            <input
              className="flex-1 bg-muted rounded-full px-4 py-1.5 text-sm outline-none focus:ring-1 focus:ring-primary"
              placeholder="Write a comment..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && text.trim() && addMutation.mutate()}
            />
            <Button size="icon" variant="ghost" onClick={() => addMutation.mutate()} disabled={!text.trim() || addMutation.isPending}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function PostCard({ post }: { post: Post }) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const likeMutation = useMutation({
    mutationFn: () => socialApi.likePost(post.id),
    onMutate: () => {
      queryClient.setQueryData<Post[]>(['posts'], (old) =>
        old?.map((p) => p.id === post.id ? { ...p, is_liked: !p.is_liked, like_count: p.is_liked ? p.like_count - 1 : p.like_count + 1 } : p) ?? []
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => socialApi.deletePost(post.id),
    onSuccess: () => {
      queryClient.setQueryData<Post[]>(['posts'], (old) => old?.filter((p) => p.id !== post.id) ?? []);
    },
  });

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="flex items-center justify-between p-4 pb-3">
          <div className="flex items-center gap-3">
            <Avatar username={post.author_username} avatar={post.author_avatar} />
            <div>
              <p className="font-semibold text-sm">@{post.author_username}</p>
              <p className="text-xs text-muted-foreground">{timeAgo(post.created_at)}</p>
            </div>
          </div>
          {post.user_id === user?.id && (
            <button onClick={() => deleteMutation.mutate()} className="text-muted-foreground hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="px-4 pb-3 text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>

        {post.image_url && (
          <img
            src={post.image_url.startsWith('http') ? post.image_url : `${BASE_URL}${post.image_url}`}
            alt="Post"
            className="w-full max-h-[480px] object-cover"
          />
        )}

        <div className="flex items-center gap-1 px-4 py-2">
          <button
            onClick={() => likeMutation.mutate()}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors ${
              post.is_liked ? 'text-red-500 bg-red-50' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            <Heart className={`h-4 w-4 ${post.is_liked ? 'fill-current' : ''}`} />
            {post.like_count > 0 && <span>{post.like_count}</span>}
          </button>
        </div>

        <CommentSection post={post} />
      </CardContent>
    </Card>
  );
}

function CreatePost({ onCreated }: { onCreated: (post: Post) => void }) {
  const { user } = useAuthStore();
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('content', text.trim());
      if (imageFile) fd.append('image', imageFile);
      const post = await socialApi.createPost(fd);
      onCreated(post);
      setText('');
      setImageFile(null);
      setPreview(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex gap-3">
          <Avatar username={user?.username} avatar={user?.avatar_url} />
          <textarea
            className="flex-1 bg-muted rounded-xl px-4 py-2.5 text-sm resize-none outline-none focus:ring-1 focus:ring-primary min-h-[80px]"
            placeholder="What's cooking? Share a meal, tip, or food photo..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        {preview && (
          <div className="relative inline-block ml-14">
            <img src={preview} className="max-h-48 rounded-lg object-cover" alt="preview" />
            <button onClick={() => { setImageFile(null); setPreview(null); }} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5">
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
        <div className="flex items-center justify-between ml-14">
          <button onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
            <ImageIcon className="h-4 w-4" /> Photo
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
          <Button onClick={handleSubmit} disabled={!text.trim() || loading} size="sm">
            {loading ? 'Posting...' : 'Post'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function FeedPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['posts'],
    queryFn: socialApi.posts,
  });

  const handleCreated = useCallback((post: Post) => {
    queryClient.setQueryData<Post[]>(['posts'], (old) => [post, ...(old ?? [])]);
  }, [queryClient]);

  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem('access_token');
    if (!token) return;
    const socket = getSocket(token);

    socket.on('post_new', (post: Post) => {
      if (post.user_id === user.id) return;
      queryClient.setQueryData<Post[]>(['posts'], (old) => [post, ...(old ?? [])]);
    });
    socket.on('post_like', ({ post_id, like_count }: { post_id: string; like_count: number }) => {
      queryClient.setQueryData<Post[]>(['posts'], (old) => old?.map((p) => p.id === post_id ? { ...p, like_count } : p) ?? []);
    });
    socket.on('post_comment', ({ post_id, comment }: { post_id: string; comment: PostComment }) => {
      queryClient.setQueryData<PostComment[]>(['comments', post_id], (old) => {
        const list = old ?? [];
        return list.find((c) => c.id === comment.id) ? list : [...list, comment];
      });
      queryClient.setQueryData<Post[]>(['posts'], (old) => old?.map((p) => p.id === post_id ? { ...p, comment_count: p.comment_count + 1 } : p) ?? []);
    });
    socket.on('post_delete', ({ post_id }: { post_id: string }) => {
      queryClient.setQueryData<Post[]>(['posts'], (old) => old?.filter((p) => p.id !== post_id) ?? []);
    });

    return () => { socket.off('post_new'); socket.off('post_like'); socket.off('post_comment'); socket.off('post_delete'); };
  }, [user, queryClient]);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h1 className="text-3xl font-bold">Feed</h1>
        <p className="text-muted-foreground">See what the community is cooking</p>
      </div>

      <CreatePost onCreated={handleCreated} />

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="animate-pulse"><CardContent className="h-36 pt-4" /></Card>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg font-medium">No posts yet.</p>
          <p className="text-sm">Be the first to share something!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>
      )}
    </div>
  );
}
