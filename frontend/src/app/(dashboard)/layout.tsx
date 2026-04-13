'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import {
  Home, BookOpen, User, LogOut, UtensilsCrossed, Trophy, MessageSquare, ShoppingCart, CreditCard, Sun, Moon, HelpCircle,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';

const navItems = [
  { href: '/circles', icon: Home, label: 'Circles', tourId: 'tour-circles' },
  { href: '/recipes', icon: BookOpen, label: 'Recipes', tourId: 'tour-recipes' },
  { href: '/recipes/recipe-of-week', icon: Trophy, label: 'Recipe of Week', tourId: 'tour-recipe-of-week' },
  { href: '/feed', icon: UtensilsCrossed, label: 'Feed', tourId: 'tour-feed' },
  { href: '/messages', icon: MessageSquare, label: 'Messages', tourId: 'tour-messages' },
  { href: '/profile', icon: User, label: 'Profile', tourId: 'tour-profile' },
  { href: '/billing', icon: CreditCard, label: 'Billing', tourId: 'tour-billing' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, _hasHydrated, setHasHydrated } = useAuthStore();
  const { logoutAction } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [tourTrigger, setTourTrigger] = useState(0);

  // Fallback: if onRehydrateStorage didn't fire (e.g. no localStorage data),
  // force _hasHydrated to true after mount so we don't get stuck on blank screen.
  useEffect(() => {
    if (!_hasHydrated) setHasHydrated(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, _hasHydrated, router]);

  // Wait for store to rehydrate from localStorage before making auth decisions
  if (!_hasHydrated) return <div className="min-h-screen bg-background" />;
  if (!isAuthenticated) return <div className="min-h-screen bg-background" />;

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card hidden md:flex flex-col">
        <div className="p-6 border-b">
          <Link href="/circles" className="flex items-center gap-2">
            <span className="text-2xl">🍽️</span>
            <span className="text-xl font-bold text-primary">MealBoard</span>
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ href, icon: Icon, label, tourId }) => (
            <Link
              key={href}
              href={href}
              data-tour={tourId}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                pathname.startsWith(href)
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t space-y-1">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium w-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <Link
            href="/circles"
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              pathname.includes('/grocery')
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          >
            <ShoppingCart className="h-4 w-4" />
            Order on Instacart
          </Link>
          <button
            onClick={() => setTourTrigger((t) => t + 1)}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium w-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <HelpCircle className="h-4 w-4" />
            Take the tour
          </button>
          <Button variant="ghost" className="w-full justify-start gap-3" onClick={logoutAction}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </aside>

      <OnboardingTour externalTrigger={tourTrigger} />

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {/* Mobile nav */}
        <div className="md:hidden border-b bg-card px-4 py-3 flex items-center justify-between">
          <Link href="/circles" className="flex items-center gap-2">
            <span className="text-xl">🍽️</span>
            <span className="font-bold text-primary">MealBoard</span>
          </Link>
          <div className="flex gap-2">
            {navItems.map(({ href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  'p-2 rounded-md',
                  pathname.startsWith(href) ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <Icon className="h-5 w-5" />
              </Link>
            ))}
            <Link
              href="/circles"
              className={cn('p-2 rounded-md', pathname.includes('/grocery') ? 'text-primary' : 'text-muted-foreground')}
            >
              <ShoppingCart className="h-5 w-5" />
            </Link>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
