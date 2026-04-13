'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { X, ChevronRight, ChevronLeft } from 'lucide-react';

const STORAGE_KEY = 'mealboard-tour-done';

interface TourStep {
  target?: string; // matches data-tour attribute
  title: string;
  description: string;
  position?: 'right' | 'center';
}

const STEPS: TourStep[] = [
  {
    title: 'Welcome to MealBoard! 🍽️',
    description:
      "Let's take a quick tour so you know your way around. You can skip at any time.",
    position: 'center',
  },
  {
    target: 'tour-circles',
    title: 'Circles',
    description:
      'A Circle is your shared cooking space — a household, roommates, or any group. Create one or join an existing one with an invite code.',
    position: 'right',
  },
  {
    target: 'tour-recipes',
    title: 'Recipes',
    description:
      'Browse the community recipe library or add your own. Any recipe can be proposed for an upcoming meal slot in your circle.',
    position: 'right',
  },
  {
    target: 'tour-recipe-of-week',
    title: 'Recipe of the Week',
    description:
      'Each week the community votes on a featured recipe. Cast your vote to influence the pick!',
    position: 'right',
  },
  {
    target: 'tour-feed',
    title: 'Feed',
    description:
      'See what your circle is cooking. Share meal photos, reactions, and tips with your group.',
    position: 'right',
  },
  {
    target: 'tour-messages',
    title: 'Messages',
    description:
      'Direct messages between circle members. Notes auto-expire after 7 days to keep things tidy.',
    position: 'right',
  },
  {
    target: 'tour-profile',
    title: 'Your Profile',
    description:
      'Set your dietary restrictions, allergies, and calorie goals here. MealBoard will warn you when a recipe conflicts with your needs.',
    position: 'right',
  },
  {
    title: 'Inside a Circle',
    description:
      'Open any circle to find: Calendar (plan meals by day), Vote (pick this week\'s meals together), Grocery (auto-generated shopping list), Pantry (what you already have), and Budget tracking.',
    position: 'center',
  },
  {
    title: "You're all set! 🎉",
    description:
      'Create your first circle or join one with an invite code. Happy cooking!',
    position: 'center',
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface OnboardingTourProps {
  /** Increment this number to re-trigger the tour from outside. */
  externalTrigger?: number;
}

export function OnboardingTour({ externalTrigger = 0 }: OnboardingTourProps) {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);

  // Show tour on first visit
  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEY)) {
      setVisible(true);
    }
  }, []);

  // Allow external replay trigger
  useEffect(() => {
    if (externalTrigger > 0) {
      localStorage.removeItem(STORAGE_KEY);
      setStep(0);
      setVisible(true);
    }
  }, [externalTrigger]);

  const current = STEPS[step];
  const isCenter = !current.target || current.position === 'center';
  const isLast = step === STEPS.length - 1;

  // Measure target element whenever step changes
  useEffect(() => {
    if (!visible || !current.target) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(`[data-tour="${current.target}"]`);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setTargetRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [step, visible, current.target]);

  const done = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, '1');
    setVisible(false);
  }, []);

  const next = () => {
    if (step < STEPS.length - 1) setStep((s) => s + 1);
    else done();
  };

  const prev = () => setStep((s) => Math.max(0, s - 1));

  if (!visible) return null;

  // Tooltip positioning for sidebar spotlight steps
  const tooltipTop = targetRect
    ? targetRect.top + targetRect.height / 2
    : undefined;
  const tooltipLeft = targetRect
    ? targetRect.left + targetRect.width + 16
    : undefined;

  return (
    <>
      {/* Dark backdrop — transparent when spotlight is active so the box-shadow handles it */}
      <div
        className="fixed inset-0 z-[9990]"
        style={{ background: isCenter ? 'rgba(0,0,0,0.6)' : 'transparent' }}
        onClick={isCenter ? done : undefined}
      />

      {/* Spotlight: box-shadow punches a hole in the overlay around the target */}
      {targetRect && (
        <div
          aria-hidden
          style={{
            position: 'fixed',
            top: targetRect.top - 6,
            left: targetRect.left - 10,
            width: targetRect.width + 20,
            height: targetRect.height + 12,
            borderRadius: 8,
            boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
            zIndex: 9991,
            pointerEvents: 'none',
            transition: 'top 0.25s ease, left 0.25s ease, width 0.25s ease, height 0.25s ease',
          }}
        />
      )}

      {/* Centre modal (welcome / info / done steps) */}
      {isCenter && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pointer-events-none">
          <div className="bg-card border rounded-xl shadow-2xl p-6 w-full max-w-sm pointer-events-auto">
            <TourCard
              step={step}
              total={STEPS.length}
              title={current.title}
              description={current.description}
              isLast={isLast}
              onNext={next}
              onPrev={prev}
              onClose={done}
            />
          </div>
        </div>
      )}

      {/* Sidebar tooltip — positioned right of the spotlight */}
      {!isCenter && targetRect && (
        <div
          className="bg-card border rounded-xl shadow-2xl p-4 pointer-events-auto"
          style={{
            position: 'fixed',
            top: tooltipTop,
            left: tooltipLeft,
            width: 272,
            transform: 'translateY(-50%)',
            zIndex: 9999,
            transition: 'top 0.25s ease, left 0.25s ease',
          }}
        >
          {/* Arrow pointing left toward the spotlight */}
          <div
            aria-hidden
            style={{
              position: 'absolute',
              left: -8,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 0,
              height: 0,
              borderTop: '8px solid transparent',
              borderBottom: '8px solid transparent',
              borderRight: '8px solid hsl(var(--border))',
            }}
          />
          <TourCard
            step={step}
            total={STEPS.length}
            title={current.title}
            description={current.description}
            isLast={isLast}
            onNext={next}
            onPrev={prev}
            onClose={done}
          />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

interface TourCardProps {
  step: number;
  total: number;
  title: string;
  description: string;
  isLast: boolean;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}

function TourCard({ step, total, title, description, isLast, onNext, onPrev, onClose }: TourCardProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-base leading-snug">{title}</h3>
        <button
          onClick={onClose}
          aria-label="Skip tour"
          className="text-muted-foreground hover:text-foreground shrink-0 mt-0.5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>

      {/* Progress dots */}
      <div className="flex gap-1 pt-1">
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all ${
              i === step ? 'w-4 bg-primary' : 'w-1.5 bg-muted-foreground/30'
            }`}
          />
        ))}
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        {step > 0 && (
          <Button size="sm" variant="ghost" onClick={onPrev}>
            <ChevronLeft className="h-3 w-3 mr-1" />
            Back
          </Button>
        )}
        <Button size="sm" onClick={onNext}>
          {isLast ? 'Get started' : 'Next'}
          {!isLast && <ChevronRight className="h-3 w-3 ml-1" />}
        </Button>
      </div>
    </div>
  );
}
