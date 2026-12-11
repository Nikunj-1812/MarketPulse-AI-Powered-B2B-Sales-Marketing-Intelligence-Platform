import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Clock } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { ControlledSelect, FormField, Input } from '@/components/ui/FormControls';
import { Card } from '@/components/ui/Card';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const PUBLIC_ROLE_OPTIONS = [
  'Sales Representative',
  'Sales Manager',
  'Marketing Manager',
];

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Valid email address is required'),
    phone: z.string().trim().max(30).optional(),
    companyName: z.string().trim().min(2, 'Company name is required').max(140),
    jobTitle: z.string().trim().min(2, 'Job title is required').max(100),
    department: z.string().trim().min(2, 'Department is required').max(100),
    requestedRole: z.enum(PUBLIC_ROLE_OPTIONS, {
      error: 'Please select a requested role',
    }),
    registrationMessage: z.string().trim().max(500).optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    termsAccepted: z.boolean().refine((v) => v === true, {
      message: 'You must accept the Terms and Privacy Policy',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const { isAuthenticated, register: registerAccount } = useAuth();
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const [submittedApp, setSubmittedApp] = useState(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      companyName: '',
      jobTitle: '',
      department: '',
      requestedRole: 'Sales Representative',
      registrationMessage: '',
      password: '',
      confirmPassword: '',
      termsAccepted: false,
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const result = await registerAccount({
        name: values.name,
        email: values.email,
        phone: values.phone || '',
        companyName: values.companyName,
        jobTitle: values.jobTitle,
        department: values.department,
        requestedRole: values.requestedRole,
        registrationMessage: values.registrationMessage || '',
        password: values.password,
        termsAccepted: values.termsAccepted,
      });

      setSubmittedApp({
        name: result?.user?.name || values.name,
        email: result?.user?.email || values.email,
        requestedRole: result?.user?.requestedRole || values.requestedRole,
        status: result?.user?.status || 'Pending Approval',
      });
      toast.success(
        'Application submitted',
        'Your registration is awaiting Administrator approval.'
      );
    } catch (err) {
      setServerError(err.message || 'Registration failed.');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-app-bg px-4 py-12">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle showLabel />
      </div>

      <Card className="w-full max-w-xl rounded-2xl border-border bg-surface p-7 shadow-lg sm:p-8 animate-[dropdownIn_260ms_ease-out]">
        {submittedApp ? (
          <div className="space-y-5 py-2 animate-[dropdownIn_220ms_ease-out]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-muted text-navy">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-navy">
                  Registration Pending Approval
                </h1>
                <p className="text-xs text-ink-muted">
                  Status: <strong>{submittedApp.status}</strong> · Requested Role:{' '}
                  <strong>{submittedApp.requestedRole}</strong>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-app-bg p-4 text-sm text-secondary space-y-2">
              <p>
                Thank you, <strong className="text-navy">{submittedApp.name}</strong>. Your
                application for <strong className="text-navy">{submittedApp.email}</strong> has
                been queued for Administrator review.
              </p>
              <ul className="space-y-1.5 pt-2 text-xs">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-navy" />
                  <span>
                    An Administrator will review your requested role ({submittedApp.requestedRole})
                    and confirm your final assignment.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-navy" />
                  <span>Once approved, activate your account to sign in.</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                to="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-5 text-xs font-semibold text-primary-contrast hover:bg-primary-hover"
              >
                Return to Sign In
              </Link>
              <Link
                to="/activate"
                className="text-xs font-medium text-navy underline underline-offset-2"
              >
                Already have an activation token?
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <BrandLogo size="md" />
              <div>
                <h1 className="text-xl font-semibold text-navy">
                  Request MarketPulse Access
                </h1>
                <p className="text-xs text-ink-muted">
                  Select your requested workspace role below. An Administrator will review and approve your access.
                </p>
              </div>
            </div>

            {serverError ? (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-300 bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger"
              >
                {serverError}
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="reg-name" label="Full Name" required error={errors.name?.message}>
                  <Input
                    id="reg-name"
                    placeholder="Aarav Sharma"
                    error={errors.name?.message}
                    {...register('name')}
                  />
                </FormField>

                <FormField id="reg-email" label="Work Email" required error={errors.email?.message}>
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder="aarav@company.example.com"
                    error={errors.email?.message}
                    {...register('email')}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="reg-company" label="Company Name" required error={errors.companyName?.message}>
                  <Input
                    id="reg-company"
                    placeholder="Zaveri Jewels Pvt Ltd"
                    error={errors.companyName?.message}
                    {...register('companyName')}
                  />
                </FormField>

                <FormField id="reg-phone" label="Phone Number" error={errors.phone?.message}>
                  <Input
                    id="reg-phone"
                    placeholder="+91 98200 00000"
                    {...register('phone')}
                  />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="reg-job" label="Job Title" required error={errors.jobTitle?.message}>
                  <Input
                    id="reg-job"
                    placeholder="Account Executive"
                    error={errors.jobTitle?.message}
                    {...register('jobTitle')}
                  />
                </FormField>

                <FormField id="reg-dept" label="Department" required error={errors.department?.message}>
                  <Input
                    id="reg-dept"
                    placeholder="Enterprise Sales"
                    error={errors.department?.message}
                    {...register('department')}
                  />
                </FormField>
              </div>

              {/* Animated Scrollable Public Role Selection Dropdown (Admin Excluded) */}
              <FormField
                id="reg-role"
                label="Requested Role"
                required
                hint="Saved as your requested role. Final role is assigned by an Administrator upon approval."
                error={errors.requestedRole?.message}
              >
                <ControlledSelect
                  id="reg-role"
                  control={control}
                  name="requestedRole"
                  aria-label="Requested Role"
                >
                  {PUBLIC_ROLE_OPTIONS.map((roleOpt) => (
                    <option key={roleOpt} value={roleOpt}>
                      {roleOpt}
                    </option>
                  ))}
                </ControlledSelect>
              </FormField>

              <FormField id="reg-msg" label="Registration Note">
                <Input
                  id="reg-msg"
                  placeholder="Briefly describe your team or territory"
                  {...register('registrationMessage')}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="reg-pass" label="Password" required error={errors.password?.message}>
                  <Input
                    id="reg-pass"
                    type="password"
                    placeholder="Min 8 chars (letter + number)"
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
                    placeholder="Re-enter password"
                    error={errors.confirmPassword?.message}
                    {...register('confirmPassword')}
                  />
                </FormField>
              </div>

              <div>
                <label className="flex items-start gap-2.5 text-xs text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
                    {...register('termsAccepted')}
                  />
                  <span>
                    I agree to the MarketPulse Terms of Use and Privacy Notice and understand an
                    Administrator must approve my account before access is granted.
                  </span>
                </label>
                {errors.termsAccepted?.message ? (
                  <p className="mt-1 text-xs text-danger">{errors.termsAccepted.message}</p>
                ) : null}
              </div>

              <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
                Submit Registration for Approval
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-ink-muted">
              Already approved or active?{' '}
              <Link to="/login" className="font-semibold text-navy hover:underline">
                Sign in here
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
