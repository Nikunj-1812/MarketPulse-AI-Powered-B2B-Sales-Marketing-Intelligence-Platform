import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { authApi } from '@/services/auth.api';
import { RoleBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/FeedbackStates';
import { FormField, Input } from '@/components/ui/FormControls';
import { ProfileSkeleton } from '@/components/ui/Skeletons';
import { formatDateTime } from '@/lib/formatters';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include a letter')
      .regex(/[0-9]/, 'Include a number'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function ProfilePage() {
  const { user, setUser, initializing } = useAuth();
  const toast = useToast();

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      jobTitle: user?.jobTitle || '',
      department: user?.department || '',
      phone: user?.phone || '',
    },
  });

  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSaveProfile = async (values) => {
    try {
      const res = await authApi.updateProfile(values);
      setUser(res.data.user);
      toast.success('Profile updated', 'Your account details have been saved.');
    } catch (err) {
      toast.error('Update failed', err.message);
    }
  };

  const onChangePassword = async (values) => {
    try {
      const res = await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setUser(res.data.user);
      passwordForm.reset();
      toast.success(
        'Password changed',
        'Previous sessions were revoked and your current session was refreshed.'
      );
    } catch (err) {
      toast.error('Password change failed', err.message);
    }
  };

  if (initializing || !user) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Profile & Security"
          description="Manage your contact information and update your account password."
        />
        <ProfileSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile & Security"
        description="Manage your contact information and update your account password."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-semibold text-navy">
                Profile Information
              </h2>
              <p className="text-xs text-ink-muted">
                Email: <strong>{user?.email}</strong> · Last sign-in:{' '}
                {formatDateTime(user?.lastLoginAt)}
              </p>
            </div>
            {user ? <RoleBadge role={user.role} /> : null}
          </div>

          <form
            onSubmit={profileForm.handleSubmit(onSaveProfile)}
            className="mt-4 space-y-4"
          >
            <FormField
              id="prof-name"
              label="Full Name"
              required
              error={profileForm.formState.errors.name?.message}
            >
              <Input id="prof-name" {...profileForm.register('name')} />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="prof-title" label="Job Title">
                <Input id="prof-title" {...profileForm.register('jobTitle')} />
              </FormField>
              <FormField id="prof-dept" label="Department">
                <Input id="prof-dept" {...profileForm.register('department')} />
              </FormField>
            </div>

            <FormField id="prof-phone" label="Phone">
              <Input id="prof-phone" {...profileForm.register('phone')} />
            </FormField>

            <div className="flex justify-end">
              <Button
                type="submit"
                loading={profileForm.formState.isSubmitting}
              >
                Save Profile
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h2 className="border-b border-border pb-4 text-base font-semibold text-navy">
            Change Password
          </h2>
          <form
            onSubmit={passwordForm.handleSubmit(onChangePassword)}
            className="mt-4 space-y-4"
          >
            <FormField
              id="pwd-current"
              label="Current Password"
              required
              error={passwordForm.formState.errors.currentPassword?.message}
            >
              <Input
                id="pwd-current"
                type="password"
                {...passwordForm.register('currentPassword')}
              />
            </FormField>

            <FormField
              id="pwd-new"
              label="New Password"
              required
              hint="At least 8 characters with letters and numbers"
              error={passwordForm.formState.errors.newPassword?.message}
            >
              <Input
                id="pwd-new"
                type="password"
                {...passwordForm.register('newPassword')}
              />
            </FormField>

            <FormField
              id="pwd-confirm"
              label="Confirm New Password"
              required
              error={passwordForm.formState.errors.confirmPassword?.message}
            >
              <Input
                id="pwd-confirm"
                type="password"
                {...passwordForm.register('confirmPassword')}
              />
            </FormField>

            <Button
              type="submit"
              variant="secondary"
              loading={passwordForm.formState.isSubmitting}
              className="w-full"
            >
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
