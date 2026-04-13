'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { groceryApi } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';
import { useGroceryStore } from '@/store/groceryStore';
import { getCurrentWeekStart } from '@/lib/utils';
import { GroceryItem } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, Copy, ShoppingCart, ExternalLink } from 'lucide-react';
import { useEffect } from 'react';

const CATEGORY_LABELS: Record<string, string> = {
  produce: '🥬 Produce',
  dairy: '🧀 Dairy',
  protein: '🥩 Protein',
  pantry: '🥫 Pantry',
  frozen: '🧊 Frozen',
  other: '📦 Other',
};

function groupByCategory(items: GroceryItem[]) {
  const groups: Record<string, GroceryItem[]> = {};
  for (const item of items) {
    if (!groups[item.category]) groups[item.category] = [];
    groups[item.category].push(item);
  }
  return groups;
}

export default function GroceryPage() {
  const { id: circleId } = useParams<{ id: string }>();
  useSocket(circleId);
  const { items: liveItems, setItems } = useGroceryStore();
  const queryClient = useQueryClient();
  const weekStart = getCurrentWeekStart();
  const [hidePantry, setHidePantry] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['grocery', circleId, weekStart],
    queryFn: () => groceryApi.list(circleId, weekStart),
  });

  useEffect(() => {
    if (data) setItems(data);
  }, [data, setItems]);

  const regenerateMutation = useMutation({
    mutationFn: () => groceryApi.list(circleId, weekStart, true),
    onSuccess: (newItems) => {
      setItems(newItems);
      queryClient.setQueryData(['grocery', circleId, weekStart], newItems);
    },
  });

  const checkMutation = useMutation({
    mutationFn: ({ id, checked }: { id: string; checked: boolean }) =>
      groceryApi.checkItem(circleId, id, checked),
    onSuccess: (updated) => {
      queryClient.setQueryData(['grocery', circleId, weekStart], (old: GroceryItem[] | undefined) =>
        old?.map((i) => (i.id === updated.id ? updated : i))
      );
    },
  });

  const copyToClipboard = () => {
    const text = items
      .filter((i) => !i.is_checked)
      .map((i) => `${i.name}${i.quantity ? ` — ${i.quantity} ${i.unit || ''}` : ''}`)
      .join('\n');
    navigator.clipboard.writeText(text);
  };

  const orderOnInstacart = () => {
    const unchecked = items.filter((i) => !i.is_checked);
    if (unchecked.length === 0) return;
    // Copy list to clipboard so user can paste on Instacart
    const text = unchecked
      .map((i) => `${i.name}${i.quantity ? ` (${i.quantity} ${i.unit || ''})` : ''}`)
      .join(', ');
    navigator.clipboard.writeText(text);
    // Open Instacart search with the first item
    const firstItem = encodeURIComponent(unchecked[0].name);
    window.open(`https://www.instacart.com/store/search_v3?term=${firstItem}`, '_blank');
  };

  const items = liveItems.length > 0 ? liveItems : data || [];
  const filtered = hidePantry ? items.filter((i) => !i.is_checked) : items;
  const grouped = groupByCategory(filtered);
  const checkedCount = items.filter((i) => i.is_checked).length;

  if (isLoading) return <div className="animate-pulse">Loading grocery list...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Grocery List</h1>
          <p className="text-muted-foreground">{checkedCount} of {items.length} items checked off</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setHidePantry(!hidePantry)}>
            {hidePantry ? 'Show All' : 'Hide Checked'}
          </Button>
          <Button variant="outline" size="sm" onClick={copyToClipboard}>
            <Copy className="h-4 w-4 mr-1" />
            Copy
          </Button>
          <Button variant="outline" size="sm" onClick={orderOnInstacart} disabled={items.filter((i) => !i.is_checked).length === 0}>
            <ExternalLink className="h-4 w-4 mr-1" />
            Instacart
          </Button>
          <Button variant="outline" size="sm" onClick={() => regenerateMutation.mutate()} disabled={regenerateMutation.isPending}>
            <RefreshCw className={`h-4 w-4 mr-1 ${regenerateMutation.isPending ? 'animate-spin' : ''}`} />
            Regenerate
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No grocery items yet.</p>
            <p className="text-sm text-muted-foreground mt-1">Confirm meals in the calendar to auto-generate your list.</p>
            <Button className="mt-4" variant="outline" onClick={() => regenerateMutation.mutate()}>
              Generate from confirmed meals
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([category, categoryItems]) => (
            <Card key={category}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{CATEGORY_LABELS[category] || category}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {categoryItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 p-2 rounded-md hover:bg-muted transition-colors ${item.is_checked ? 'opacity-50' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={item.is_checked}
                      onChange={(e) => checkMutation.mutate({ id: item.id, checked: e.target.checked })}
                      className="h-4 w-4 rounded cursor-pointer accent-primary"
                    />
                    <span className={`flex-1 text-sm ${item.is_checked ? 'line-through text-muted-foreground' : ''}`}>
                      {item.name}
                    </span>
                    {item.quantity && (
                      <span className="text-xs text-muted-foreground">
                        {item.quantity} {item.unit}
                      </span>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
