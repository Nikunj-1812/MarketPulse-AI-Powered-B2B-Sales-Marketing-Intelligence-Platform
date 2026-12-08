import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { DEMO_ACCOUNTS } from '@/lib/constants';
import { Input } from '@/components/ui/FormControls';
import { Card } from '@/components/ui/Card';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid work email address'),
  password: z.string().min(1, 'Password is required'),
});

const SHORT_ROLE_LABEL = {
  Admin: 'Admin Role',
  'Sales Manager': 'Sales Manager',
  'Sales Representative': 'Sales Rep',
  'Marketing Manager': 'Marketing Mgr',
};

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');
  const [quickLoadingRole, setQuickLoadingRole] = useState('');
  const [showForgotNote, setShowForgotNote] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const fromPath = location.state?.from?.pathname || '/dashboard';
  const busy = isSubmitting || Boolean(quickLoadingRole);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values);
      if (user?.name) {
        toast.success(`Welcome back, ${user.name}`, `Signed in as ${user.role}`);
        navigate(fromPath, { replace: true });
      }
    } catch (err) {
      setServerError(err.message || 'Sign-in failed. Check your credentials.');
    }
  };

  const handleQuickSignIn = async (account) => {
    setValue('email', account.email, { shouldValidate: true });
    setValue('password', account.password, { shouldValidate: true });
    setServerError('');
    setQuickLoadingRole(account.role);
    try {
      await onSubmit({ email: account.email, password: account.password });
    } finally {
      setQuickLoadingRole('');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-app-bg px-4 py-12">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <Card className="w-full max-w-[460px] rounded-2xl border-border bg-surface p-7 shadow-lg sm:p-9">
        {/* Centered brand badge & heading */}
        <div className="flex flex-col items-center text-center">
          <BrandLogo size="lg" />
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-navy">
            MarketPulse
          </h1>
          <p className="mt-1 text-xs font-medium text-ink-muted">
            Enterprise B2B Sales &amp; Marketing Intelligence
          </p>
        </div>

        {/* Bounded 1-click quick demo access container */}
        <div className="mt-6 rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-navy">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="text-[11px] font-bold tracking-wide uppercase">
              Quick Demo Access (1-Click)
            </h2>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const isRoleLoading = quickLoadingRole === acc.role;
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={busy}
                  onClick={() => handleQuickSignIn(acc)}
                  aria-label={`${acc.role} 1-click demo login`}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-full bg-primary px-4 text-xs font-semibold text-primary-contrast transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="truncate">
                    {SHORT_ROLE_LABEL[acc.role] || acc.role}
                  </span>
                  {isRoleLoading ? (
                    <Loader2
                      className="h-3.5 w-3.5 shrink-0 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Horizontal divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[11px] font-medium tracking-wider text-ink-muted uppercase">
            Or Sign In With Email
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-navy"
            >
              Email Address
            </label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="admin@marketpulse.example.com"
              className="h-11 rounded-lg px-3.5"
              error={errors.email?.message}
              {...register('email')}
            />
            {errors.email?.message ? (
              <p role="alert" className="text-xs font-medium text-danger">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-navy"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowForgotNote((v) => !v)}
                className="cursor-pointer text-xs font-medium text-navy underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Forgot password?
              </button>
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-11 rounded-lg px-3.5"
              error={errors.password?.message}
              {...register('password')}
            />
            {errors.password?.message ? (
              <p role="alert" className="text-xs font-medium text-danger">
                {errors.password.message}
              </p>
            ) : null}
            {showForgotNote ? (
              <p
                role="status"
                className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-[11px] text-secondary"
              >
                Password resets are handled by your MarketPulse Administrator under User Management.
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-contrast shadow-xs transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && !quickLoadingRole ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>Sign In to Dashboard</span>
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-navy underline underline-offset-2 hover:text-primary"
          >
            Sign up here
          </Link>
        </p>
      </Card>
    </div>
  );
}
