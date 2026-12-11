import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { authApi } from '@/services/auth.api';
import { useToast } from '@/app/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { FormField, Input } from '@/components/ui/FormControls';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function ActivateAccountPage() {
  const [params] = useSearchParams();
  const toast = useToast();

  const [token, setToken] = useState(() => params.get('token') || '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activatedUser, setActivatedUser] = useState(null);

  const handleActivate = async (e) => {
    e.preventDefault();
    setError('');
    if (!token.trim()) {
      setError('Please enter your activation token.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = { token: token.trim() };
      if (password.trim()) {
        payload.password = password.trim();
      }
      const res = await authApi.activate(payload);
      setActivatedUser(res.data?.user || { email: 'your account' });
      toast.success('Account activated', 'You may now sign in with your credentials.');
    } catch (err) {
      setError(err.message || 'Activation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-app-bg px-4 py-12">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <Card className="w-full max-w-md rounded-2xl border-border bg-surface p-7 shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <BrandLogo size="md" />
          <div>
            <h1 className="text-xl font-semibold text-navy">Activate Account</h1>
            <p className="text-xs text-ink-muted">
              Complete activation using the one-time token issued by your Administrator.
            </p>
          </div>
        </div>

        {activatedUser ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-border bg-app-bg p-4 text-sm text-navy">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>Account Activated</span>
              </div>
              <p className="mt-1.5 text-xs text-secondary">
                {activatedUser.name ? `${activatedUser.name} (${activatedUser.role})` : 'Your account'} is now active.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-contrast hover:bg-primary-hover"
            >
              Proceed to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleActivate} className="mt-6 space-y-4">
            {error ? (
              <div role="alert" className="rounded-lg border border-red-300 bg-danger-bg px-3.5 py-2.5 text-xs text-danger">
                {error}
              </div>
            ) : null}

            <FormField id="act-token" label="Activation Token" required>
              <Input
                id="act-token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste 64-character activation token"
              />
            </FormField>

            <FormField
              id="act-pass"
              label="Set / Update Password (Optional for pre-approved signups, required for Admin invitations)"
            >
              <Input
                id="act-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars with letter and number"
              />
            </FormField>

            <Button type="submit" loading={submitting} className="w-full">
              <KeyRound className="h-4 w-4" />
              Activate Account
            </Button>

            <p className="text-center text-xs text-ink-muted">
              <Link to="/login" className="font-semibold text-navy hover:underline">
                Back to Login
              </Link>
            </p>
          </form>
        )}
      </Card>
    </div>
  );
}
