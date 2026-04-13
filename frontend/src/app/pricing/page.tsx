'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const features = [
  'Unlimited meal planning & voting',
  'AI-powered grocery list generation',
  'Real-time collaboration with your circle',
  'Social feed & community recipes',
  'Instant messaging',
  'Recipe of the Week voting',
  'Pantry & budget tracker',
  'Instacart grocery ordering',
  '7-day free trial — cancel anytime',
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/5 to-background flex flex-col items-center justify-center p-6">
      <div className="max-w-lg w-full space-y-8 text-center">
        <div>
          <div className="text-5xl mb-4">🍽️</div>
          <h1 className="text-4xl font-bold">MealBoard</h1>
          <p className="text-muted-foreground mt-2 text-lg">Plan meals together, effortlessly.</p>
        </div>

        <Card className="border-primary shadow-lg">
          <CardHeader className="pb-2">
            <div className="inline-block bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full mb-2">
              7-DAY FREE TRIAL
            </div>
            <CardTitle className="text-5xl font-bold">
              $5.99
              <span className="text-xl font-normal text-muted-foreground"> / month</span>
            </CardTitle>
            <p className="text-muted-foreground text-sm">Everything you need to plan meals as a team</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-3 text-left">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm">
                  <Check className="h-4 w-4 text-primary flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            <div className="pt-2 space-y-3">
              <Button asChild className="w-full" size="lg">
                <Link href="/register">Start Free Trial</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/login">Sign In</Link>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              No credit card required for trial. Cancel anytime.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
