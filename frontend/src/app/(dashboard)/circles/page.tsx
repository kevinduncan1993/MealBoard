'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { circlesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Users, ArrowRight, ChefHat, ShoppingCart, Vote, Sparkles } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { Circle } from '@/types';

export default function CirclesPage() {
  const { user } = useAuthStore();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const queryClient = useQueryClient();

  const { data: circles, isLoading } = useQuery({
    queryKey: ['circles'],
    queryFn: circlesApi.list,
  });

  const createMutation = useMutation({
    mutationFn: circlesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circles'] });
      setShowCreate(false);
      setCreateName('');
      setCreateDesc('');
    },
  });

  const joinMutation = useMutation({
    mutationFn: (code: string) => circlesApi.join(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circles'] });
      setShowJoin(false);
      setInviteCode('');
    },
  });

  if (isLoading) return <div className="animate-pulse">Loading circles...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Your Circles</h1>
          <p className="text-muted-foreground">Meal planning groups you belong to</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowJoin(!showJoin)}>
            Join Circle
          </Button>
          <Button onClick={() => setShowCreate(!showCreate)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Circle
          </Button>
        </div>
      </div>

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Create a New Circle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Circle Name</Label>
              <Input placeholder="The Smith Household" value={createName} onChange={(e) => setCreateName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Input placeholder="Our family meal plan" value={createDesc} onChange={(e) => setCreateDesc(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => createMutation.mutate({ name: createName, description: createDesc })} disabled={!createName || createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create'}
              </Button>
              <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showJoin && (
        <Card>
          <CardHeader>
            <CardTitle>Join a Circle</CardTitle>
            <CardDescription>Enter the invite code from your group</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Invite Code</Label>
              <Input placeholder="ABC123" value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} className="uppercase tracking-widest" />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => joinMutation.mutate(inviteCode)} disabled={inviteCode.length < 4 || joinMutation.isPending}>
                {joinMutation.isPending ? 'Joining...' : 'Join'}
              </Button>
              <Button variant="outline" onClick={() => setShowJoin(false)}>Cancel</Button>
            </div>
            {joinMutation.error && <p className="text-sm text-destructive">{(joinMutation.error as any).message}</p>}
          </CardContent>
        </Card>
      )}

      {circles && circles.length === 0 ? (
        <div className="space-y-6">
          {/* Welcome banner */}
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
            <CardContent className="py-10 text-center space-y-3">
              <div className="text-5xl mb-2">🍽️</div>
              <h2 className="text-2xl font-bold">Welcome to MealBoard{user?.username ? `, ${user.username}` : ''}!</h2>
              <p className="text-muted-foreground max-w-md mx-auto">
                Get started by creating your first Circle — a shared space where you and your household plan meals together.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <Button size="lg" onClick={() => setShowCreate(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create My First Circle
                </Button>
                <Button size="lg" variant="outline" onClick={() => setShowJoin(true)}>
                  Join with Invite Code
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Feature highlights */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Vote, label: 'Vote on meals', desc: 'Everyone picks their favorites' },
              { icon: ShoppingCart, label: 'Auto grocery list', desc: 'Generated from your meal plan' },
              { icon: ChefHat, label: 'Share recipes', desc: 'Build your circle cookbook' },
              { icon: Sparkles, label: 'Surprise me', desc: 'Random recipe generator' },
            ].map(({ icon: Icon, label, desc }) => (
              <Card key={label} className="text-center">
                <CardContent className="pt-6 pb-4 space-y-2">
                  <Icon className="h-7 w-7 mx-auto text-primary" />
                  <p className="font-medium text-sm">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {circles?.map((circle: Circle) => (
            <Link key={circle.id} href={`/circles/${circle.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{circle.name}</CardTitle>
                      {circle.description && (
                        <CardDescription className="mt-1">{circle.description}</CardDescription>
                      )}
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">
                      <Users className="h-3 w-3 mr-1" />
                      Code: {circle.invite_code}
                    </Badge>
                    {circle.weekly_budget && (
                      <span className="text-sm text-muted-foreground">
                        Budget: ${circle.weekly_budget}/week
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
