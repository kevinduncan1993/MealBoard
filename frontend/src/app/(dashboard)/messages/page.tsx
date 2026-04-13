'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { messagesApi } from '@/lib/api';
import { Message, Conversation } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { getSocket } from '@/lib/socket';
import { Send, Clock, Search, MessageSquare, Plus } from 'lucide-react';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

function timeLeft(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'expired';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
}

function Avatar({ username, avatar, size = 'md' }: { username?: string; avatar?: string | null; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  if (avatar) return <img src={avatar.startsWith('http') ? avatar : `${BASE_URL}${avatar}`} className={`${cls} rounded-full object-cover flex-shrink-0`} alt={username} />;
  return (
    <div className={`${cls} rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold flex-shrink-0`}>
      {username?.[0]?.toUpperCase()}
    </div>
  );
}

export default function MessagesPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeUser, setActiveUser] = useState<{ id: string; username: string; avatar_url: string | null } | null>(null);
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: messagesApi.conversations,
    refetchInterval: 10000,
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['message-users'],
    queryFn: messagesApi.users,
  });

  // Load messages when active user changes
  useEffect(() => {
    if (!activeUser) return;
    messagesApi.thread(activeUser.id).then((msgs) => {
      setMessages(msgs);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    });
  }, [activeUser?.id]);

  // Socket.io for real-time DMs
  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem('access_token');
    if (!token) return;
    const socket = getSocket(token);

    socket.on('dm_receive', (msg: Message) => {
      // Update messages if this is the active conversation
      setMessages((prev) => {
        if (msg.sender_id === activeUser?.id || msg.recipient_id === activeUser?.id) {
          return [...prev, msg];
        }
        return prev;
      });
      // Refresh conversations list
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    });

    return () => { socket.off('dm_receive'); };
  }, [user, activeUser, queryClient]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!text.trim() || !activeUser) return;
    const optimistic: Message = {
      id: `opt-${Date.now()}`,
      sender_id: user!.id,
      recipient_id: activeUser.id,
      content: text.trim(),
      expires_at: new Date(Date.now() + 24 * 3600000).toISOString(),
      read_at: null,
      created_at: new Date().toISOString(),
      sender_username: user!.username,
    };
    setMessages((prev) => [...prev, optimistic]);
    setText('');
    try {
      const msg = await messagesApi.send(activeUser.id, optimistic.content);
      setMessages((prev) => prev.map((m) => m.id === optimistic.id ? msg : m));
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
    }
  };

  const filteredUsers = allUsers.filter((u) =>
    u.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-8rem)] flex gap-4">
      {/* Conversations sidebar */}
      <div className="w-72 flex-shrink-0 flex flex-col border rounded-xl overflow-hidden bg-card">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="font-semibold">Messages</h2>
          <button onClick={() => setShowSearch(!showSearch)} className="text-muted-foreground hover:text-primary">
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {showSearch && (
          <div className="p-2 border-b">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                className="pl-8 h-8 text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {search && (
              <div className="mt-1 max-h-40 overflow-y-auto space-y-0.5">
                {filteredUsers.map((u) => (
                  <button
                    key={u.id}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted text-sm"
                    onClick={() => { setActiveUser(u); setShowSearch(false); setSearch(''); }}
                  >
                    <Avatar username={u.username} avatar={u.avatar_url} size="sm" />
                    @{u.username}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 && !showSearch ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No messages yet. Click + to start a conversation.
            </div>
          ) : (
            conversations.map((conv: Conversation) => (
              <button
                key={conv.user_id}
                onClick={() => setActiveUser({ id: conv.user_id, username: conv.username, avatar_url: conv.avatar_url })}
                className={`w-full flex items-center gap-3 p-3 hover:bg-muted/50 border-b text-left transition-colors ${
                  activeUser?.id === conv.user_id ? 'bg-primary/5 border-l-2 border-l-primary' : ''
                }`}
              >
                <Avatar username={conv.username} avatar={conv.avatar_url} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium truncate">@{conv.username}</p>
                    {conv.unread_count > 0 && (
                      <span className="bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                        {conv.unread_count}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{conv.last_message}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat panel */}
      <div className="flex-1 flex flex-col border rounded-xl overflow-hidden bg-card">
        {activeUser ? (
          <>
            {/* Header */}
            <div className="p-4 border-b flex items-center gap-3">
              <Avatar username={activeUser.username} avatar={activeUser.avatar_url} />
              <div>
                <p className="font-semibold">@{activeUser.username}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Messages disappear after 24 hours
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No messages yet. Say hello!
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.sender_id === user?.id;
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'} gap-2`}>
                      {!isMine && <Avatar username={msg.sender_username} avatar={msg.sender_avatar} size="sm" />}
                      <div className={`max-w-[70%] space-y-0.5`}>
                        <div className={`px-4 py-2 rounded-2xl text-sm ${
                          isMine ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-muted rounded-bl-sm'
                        }`}>
                          {msg.content}
                        </div>
                        <p className={`text-xs text-muted-foreground px-1 ${isMine ? 'text-right' : ''}`}>
                          <Clock className="inline h-2.5 w-2.5 mr-0.5" />
                          {timeLeft(msg.expires_at)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t flex gap-2">
              <Input
                placeholder="Type a message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                className="flex-1"
              />
              <Button onClick={sendMessage} disabled={!text.trim()} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-3">
            <MessageSquare className="h-12 w-12 opacity-20" />
            <p className="font-medium">Select a conversation</p>
            <p className="text-sm">Or click + to start a new one</p>
          </div>
        )}
      </div>
    </div>
  );
}
