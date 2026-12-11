import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '@/services/auth.api';
import { useToast } from '@/app/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { FormField, Input } from '@/components/ui/FormControls';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function ForgotPasswordPage() {
  const [params] = useSearchParams();
  const toast = useToast();

  const initialToken = params.get('token') || '';
  const [mode, setMode] = useState(initialToken ? 'reset' : 'request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    if (!email.trim()) {
      setError('Enter your work email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.forgotPassword({ email: email.trim() });
      setStatusMessage(
        res.data?.message ||
          'If an active account matches that email, reset instructions have been processed.'
      );
    } catch (err) {
      setError(err.message || 'Unable to process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    if (!token.trim() || !newPassword.trim()) {
      setError('Reset token and new password are required.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.resetPassword({ token: token.trim(), newPassword });
      toast.success('Password reset', 'You may now sign in with your new password.');
      setStatusMessage(res.data?.message || 'Password reset completed.');
    } catch (err) {
      setError(err.message || 'Reset failed.');
    } finally {
      setLoading(false);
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
            <h1 className="text-xl font-semibold text-navy">
              {mode === 'request' ? 'Reset Password' : 'Set New Password'}
            </h1>
            <p className="text-xs text-ink-muted">
              {mode === 'request'
                ? 'Request a time-limited password reset token.'
                : 'Enter your reset token and choose a strong password.'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => {
              setMode('request');
              setError('');
              setStatusMessage('');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              mode === 'request' ? 'bg-primary text-primary-contrast' : 'text-secondary hover:bg-surface-muted'
            }`}
          >
            Request Reset
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('reset');
              setError('');
              setStatusMessage('');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              mode === 'reset' ? 'bg-primary text-primary-contrast' : 'text-secondary hover:bg-surface-muted'
            }`}
          >
            Enter Reset Token
          </button>
        </div>

        {error ? (
          <div role="alert" className="mt-4 rounded-lg border border-red-300 bg-danger-bg px-3.5 py-2.5 text-xs text-danger">
            {error}
          </div>
        ) : null}

        {statusMessage ? (
          <div role="status" className="mt-4 rounded-lg border border-border bg-app-bg px-3.5 py-2.5 text-xs text-navy">
            {statusMessage}
          </div>
        ) : null}

        {mode === 'request' ? (
          <form onSubmit={handleRequest} className="mt-5 space-y-4">
            <FormField id="fp-email" label="Work Email" required>
              <Input
                id="fp-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.example.com"
              />
            </FormField>
            <Button type="submit" loading={loading} className="w-full">
              Send Reset Request
            </Button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <FormField id="rp-token" label="Reset Token" required>
              <Input
                id="rp-token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
              />
            </FormField>
            <FormField id="rp-pass" label="New Password" required>
              <Input
                id="rp-pass"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars with letter and number"
              />
            </FormField>
            <Button type="submit" loading={loading} className="w-full">
              Reset Password
            </Button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-ink-muted">
          <Link to="/login" className="font-semibold text-navy hover:underline">
            Back to Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
}
