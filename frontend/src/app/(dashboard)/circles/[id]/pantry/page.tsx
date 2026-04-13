'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { groceryApi } from '@/lib/api';
import { getDaysUntilExpiry } from '@/lib/utils';
import { PantryItem } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Package, AlertTriangle } from 'lucide-react';

export default function PantryPage() {
  const { id: circleId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', quantity: '', unit: '', expiry_date: '', category: 'other' });

  const { data: items, isLoading } = useQuery({
    queryKey: ['pantry', circleId],
    queryFn: () => groceryApi.pantry(circleId),
  });

  const addMutation = useMutation({
    mutationFn: () => groceryApi.addPantry(circleId, {
      name: form.name,
      quantity: form.quantity ? parseFloat(form.quantity) : undefined,
      unit: form.unit || undefined,
      expiry_date: form.expiry_date || undefined,
      category: form.category,
    } as any),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pantry', circleId] });
      setShowAdd(false);
      setForm({ name: '', quantity: '', unit: '', expiry_date: '', category: 'other' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (itemId: string) => groceryApi.deletePantry(circleId, itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pantry', circleId] }),
  });

  if (isLoading) return <div className="animate-pulse">Loading pantry...</div>;

  const expiringItems = items?.filter((i) => i.expiry_date && getDaysUntilExpiry(i.expiry_date) <= 3) || [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pantry</h1>
          <p className="text-muted-foreground">{items?.length || 0} items in stock</p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </div>

      {expiringItems.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-orange-700 mb-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="font-medium text-sm">Items expiring soon</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {expiringItems.map((item) => (
                <Badge key={item.id} variant="warning">
                  {item.name} — {getDaysUntilExpiry(item.expiry_date!)} day(s)
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Add Pantry Item</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1 col-span-2">
                <Label>Name *</Label>
                <Input placeholder="Olive oil" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Quantity</Label>
                <Input type="number" placeholder="2" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Unit</Label>
                <Input placeholder="bottles" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Expiry Date</Label>
                <Input type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => addMutation.mutate()} disabled={!form.name || addMutation.isPending}>
                {addMutation.isPending ? 'Adding...' : 'Add'}
              </Button>
              <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {items && items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Your pantry is empty. Add items to track your stock.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items?.map((item: PantryItem) => {
            const daysLeft = item.expiry_date ? getDaysUntilExpiry(item.expiry_date) : null;
            const isExpiringSoon = daysLeft !== null && daysLeft <= 3;
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between p-3 border rounded-lg ${isExpiringSoon ? 'border-orange-300 bg-orange-50' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-medium">{item.name}</span>
                  {item.quantity && (
                    <span className="text-sm text-muted-foreground">{item.quantity} {item.unit}</span>
                  )}
                  {item.expiry_date && (
                    <Badge variant={isExpiringSoon ? 'warning' : 'outline'} className="text-xs">
                      {isExpiringSoon ? `⚠️ ${daysLeft}d left` : `Exp: ${item.expiry_date}`}
                    </Badge>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteMutation.mutate(item.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
