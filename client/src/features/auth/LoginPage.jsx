import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { DEMO_ACCOUNTS } from '@/lib/constants';
import { Input } from '@/components/ui/FormControls';
import { Card } from '@/components/ui/Card';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { DemoCredentialsModal } from './DemoCredentialsModal';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid work email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [serverError, setServerError] = useState('');
  const [showForgotNote, setShowForgotNote] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [selectedDemoRole, setSelectedDemoRole] = useState('');
  const [demoLoadingRole, setDemoLoadingRole] = useState('');

  const showDemoAccess =
    import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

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

  const handleSelectDemoAccount = async (account) => {
    setSelectedDemoRole(account.role);
    setValue('email', account.email, { shouldValidate: true });
    setValue('password', account.password, { shouldValidate: true });
    setServerError('');
    setDemoLoadingRole(account.role);
    try {
      const user = await login({
        email: account.email,
        password: account.password,
      });
      setDemoModalOpen(false);
      if (user?.name) {
        toast.success(`Welcome back, ${user.name}`, `Signed in as ${user.role}`);
        navigate(fromPath, { replace: true });
      }
    } catch (err) {
      setDemoModalOpen(false);
      setServerError(err.message || 'Demo sign-in failed. Check your server connection.');
    } finally {
      setDemoLoadingRole('');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-app-bg px-4 py-12">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <Card className="w-full max-w-[440px] rounded-2xl border-border bg-surface p-7 shadow-lg sm:p-9">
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

        {serverError ? (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger dark:border-red-900/60"
          >
            {serverError}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="mt-7 space-y-4"
        >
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
              placeholder="name@company.com"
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
                className="cursor-pointer text-xs font-medium text-navy underline underline-offset-2 hover:text-[#22C55E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E]"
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
            disabled={isSubmitting}
            className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-contrast shadow-xs transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>Sign In to Dashboard</span>
          </button>
        </form>

        {/* Minimal Demo Access trigger button below main login form */}
        {showDemoAccess ? (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="group inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#303030] bg-[#242424] px-4 text-xs font-medium text-[#F5F5F5] shadow-2xs transition-all duration-150 hover:border-[#525252] hover:bg-[#141414] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373]"
            >
              <KeyRound
                className="h-3.5 w-3.5 text-[#A3A3A3] transition-colors group-hover:text-[#F5F5F5]"
                aria-hidden="true"
              />
              <span>Demo Access</span>
            </button>
          </div>
        ) : null}

        <p className="mt-5 text-center text-xs text-ink-muted">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-navy underline underline-offset-2 hover:text-[#22C55E]"
          >
            Sign up here
          </Link>
        </p>
      </Card>

      {showDemoAccess ? (
        <DemoCredentialsModal
          open={demoModalOpen}
          onClose={() => {
            if (!demoLoadingRole) setDemoModalOpen(false);
          }}
          accounts={DEMO_ACCOUNTS}
          selectedRole={selectedDemoRole}
          loadingRole={demoLoadingRole}
          onSelectAccount={handleSelectDemoAccount}
        />
      ) : null}
    </div>
  );
}
