import Link from 'next/link';
import { RegisterForm } from '@/components/auth/RegisterForm';

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-orange-600">🍽️ MealBoard</h1>
          <p className="text-muted-foreground mt-2">Plan meals together, effortlessly</p>
        </div>
        <RegisterForm />
        <p className="text-center text-xs text-muted-foreground mt-4">
          By signing up you agree to our{' '}
          <Link href="/terms" className="underline hover:text-primary">Terms of Service</Link>{' '}
          and{' '}
          <Link href="/privacy" className="underline hover:text-primary">Privacy Policy</Link>.
        </p>
      </div>
    </div>
  );
}
