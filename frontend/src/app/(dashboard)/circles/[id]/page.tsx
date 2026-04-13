'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { circlesApi } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';
import { useCircleStore } from '@/store/circleStore';
import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Calendar, ShoppingCart, Package, DollarSign, Vote, Copy } from 'lucide-react';
import { CircleMember } from '@/types';

const circleNav = [
  { href: 'vote', icon: Vote, label: 'Vote', description: 'Cast votes on meal proposals' },
  { href: 'calendar', icon: Calendar, label: 'Calendar', description: 'Weekly meal schedule' },
  { href: 'grocery', icon: ShoppingCart, label: 'Grocery', description: 'Shopping list' },
  { href: 'pantry', icon: Package, label: 'Pantry', description: 'Pantry inventory' },
  { href: 'budget', icon: DollarSign, label: 'Budget', description: 'Weekly budget tracker' },
];

export default function CirclePage() {
  const { id } = useParams<{ id: string }>();
  const { setActiveCircle, setMembers } = useCircleStore();
  useSocket(id);

  const { data: circle, isLoading } = useQuery({
    queryKey: ['circle', id],
    queryFn: () => circlesApi.get(id),
  });

  useEffect(() => {
    if (circle) {
      setActiveCircle(circle);
      if (circle.members) setMembers(circle.members);
    }
  }, [circle, setActiveCircle, setMembers]);

  if (isLoading) return <div className="animate-pulse">Loading circle...</div>;
  if (!circle) return <div>Circle not found</div>;

  const copyInviteCode = () => {
    navigator.clipboard.writeText(circle.invite_code);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">{circle.name}</h1>
          {circle.description && <p className="text-muted-foreground">{circle.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1 cursor-pointer" onClick={copyInviteCode}>
            <Copy className="h-3 w-3" />
            {circle.invite_code}
          </Badge>
        </div>
      </div>

      {/* Members */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Members ({circle.members?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {circle.members?.map((member: CircleMember) => (
              <div key={member.user_id} className="flex items-center gap-2 bg-muted rounded-full px-3 py-1.5">
                <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">
                  {member.username[0].toUpperCase()}
                </div>
                <span className="text-sm font-medium">{member.username}</span>
                {member.role !== 'member' && (
                  <Badge variant="secondary" className="text-xs">{member.role}</Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Navigation cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {circleNav.map(({ href, icon: Icon, label, description }) => (
          <Link key={href} href={`/circles/${id}/${href}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-md">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg">{label}</h3>
                </div>
                <p className="text-sm text-muted-foreground">{description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {circle.weekly_budget && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-6">
            <p className="text-sm text-green-700">
              Weekly budget: <strong>${Number(circle.weekly_budget).toFixed(2)}</strong>
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
