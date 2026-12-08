import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField, Input } from '@/components/ui/FormControls';
import { Card } from '@/components/ui/Card';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Valid email address is required'),
    jobTitle: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const { isAuthenticated, register: registerAccount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      jobTitle: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await registerAccount({
        name: values.name,
        email: values.email,
        jobTitle: values.jobTitle || '',
        phone: values.phone || '',
        password: values.password,
      });
      toast.success(
        'Account created',
        `Welcome ${user.name}! Assigned role: ${user.role}.`
      );
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed.');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-app-bg px-4 py-12">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <Card className="w-full max-w-lg rounded-2xl border-border bg-surface p-7 shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <BrandLogo size="md" />
          <div>
            <h1 className="text-xl font-semibold text-navy">
              Create your MarketPulse account
            </h1>
            <p className="text-xs text-ink-muted">
              Self-registered accounts start as Sales Representatives; Admins manage role upgrades.
            </p>
          </div>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <FormField
            id="reg-name"
            label="Full Name"
            required
            error={errors.name?.message}
          >
            <Input
              id="reg-name"
              placeholder="Aarav Sharma"
              error={errors.name?.message}
              {...register('name')}
            />
          </FormField>

          <FormField
            id="reg-email"
            label="Work Email"
            required
            error={errors.email?.message}
          >
            <Input
              id="reg-email"
              type="email"
              placeholder="aarav@company.example.com"
              error={errors.email?.message}
              {...register('email')}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="reg-job"
              label="Job Title"
              error={errors.jobTitle?.message}
            >
              <Input
                id="reg-job"
                placeholder="Account Executive"
                {...register('jobTitle')}
              />
            </FormField>

            <FormField
              id="reg-phone"
              label="Phone"
              error={errors.phone?.message}
            >
              <Input
                id="reg-phone"
                placeholder="+91 98200 00000"
                {...register('phone')}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="reg-password"
              label="Password"
              required
              hint="Min 8 chars, letter & number"
              error={errors.password?.message}
            >
              <Input
                id="reg-password"
                type="password"
                error={errors.password?.message}
                {...register('password')}
              />
            </FormField>

            <FormField
              id="reg-confirm"
              label="Confirm Password"
              required
              error={errors.confirmPassword?.message}
            >
              <Input
                id="reg-confirm"
                type="password"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
            </FormField>
          </div>

          <Button
            type="submit"
            loading={isSubmitting}
            className="w-full"
            size="lg"
          >
            Create Account
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-navy underline underline-offset-2 hover:text-primary">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
