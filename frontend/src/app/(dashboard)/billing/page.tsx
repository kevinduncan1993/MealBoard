'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { billingApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, AlertCircle, CreditCard, ExternalLink } from 'lucide-react';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active: { label: 'Active', color: 'text-green-600' },
  trialing: { label: 'Free Trial', color: 'text-blue-600' },
  past_due: { label: 'Payment Past Due', color: 'text-orange-600' },
  canceled: { label: 'Canceled', color: 'text-red-600' },
  inactive: { label: 'No Subscription', color: 'text-muted-foreground' },
};

export default function BillingPage() {
  const params = useSearchParams();
  const success = params.get('success');
  const canceled = params.get('canceled');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: billing, isLoading } = useQuery({
    queryKey: ['billing-status'],
    queryFn: billingApi.status,
  });

  const handleCheckout = async () => {
    setCheckoutLoading(true);
    setError(null);
    try {
      const { url } = await billingApi.checkout();
      window.location.href = url;
    } catch {
      setError('Could not start checkout. Please make sure Stripe is configured or try again later.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handlePortal = async () => {
    setPortalLoading(true);
    setError(null);
    try {
      const { url } = await billingApi.portal();
      window.location.href = url;
    } catch {
      setError('Could not open billing portal. Please try again later.');
    } finally {
      setPortalLoading(false);
    }
  };

  const status = billing?.subscription_status || 'inactive';
  const statusInfo = STATUS_LABELS[status] || STATUS_LABELS.inactive;
  const isSubscribed = status === 'active' || status === 'trialing';

  if (isLoading) return <div className="animate-pulse">Loading billing info...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Billing</h1>
        <p className="text-muted-foreground">Manage your MealBoard subscription</p>
      </div>

      {success && (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800">
          <CheckCircle className="h-5 w-5 flex-shrink-0" />
          <p className="text-sm font-medium">Subscription activated! Welcome to MealBoard.</p>
        </div>
      )}

      {canceled && (
        <div className="flex items-center gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p className="text-sm">Checkout canceled. Your plan has not changed.</p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-lg">
                {isSubscribed ? 'MealBoard Pro' : 'No active plan'}
              </p>
              <p className={`text-sm font-medium ${statusInfo.color}`}>{statusInfo.label}</p>
              {billing?.trial_ends_at && status === 'trialing' && (
                <p className="text-xs text-muted-foreground mt-1">
                  Trial ends {new Date(billing.trial_ends_at).toLocaleDateString()}
                </p>
              )}
            </div>
            <div className="text-right">
              {isSubscribed && (
                <>
                  <p className="text-2xl font-bold">$5.99</p>
                  <p className="text-sm text-muted-foreground">per month</p>
                </>
              )}
            </div>
          </div>

          {isSubscribed ? (
            <Button variant="outline" onClick={handlePortal} disabled={portalLoading} className="gap-2">
              <ExternalLink className="h-4 w-4" />
              {portalLoading ? 'Opening...' : 'Manage Subscription'}
            </Button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Subscribe for $5.99/month to unlock all features. Start with a 7-day free trial.
              </p>
              <Button onClick={handleCheckout} disabled={checkoutLoading} className="gap-2">
                <CreditCard className="h-4 w-4" />
                {checkoutLoading ? 'Redirecting...' : 'Start Free Trial — $5.99/mo'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What&apos;s included</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {[
              'Unlimited meal planning & voting',
              'AI-powered grocery list generation',
              'Real-time collaboration with your circle',
              'Social feed & community recipes',
              'Instant messaging',
              'Pantry & budget tracker',
              'Instacart grocery ordering',
            ].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                {f}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
