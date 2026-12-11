import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Activity,
  Bell,
  Briefcase,
  Camera,
  KeyRound,
  LogOut,
  Monitor,
  Palette,
  Shield,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useTheme } from '@/app/providers/ThemeProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { profileApi } from '@/services/profile.api';
import { formatDateTime } from '@/lib/formatters';
import { Badge, RoleBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/FeedbackStates';
import { FormField, Input, Select } from '@/components/ui/FormControls';
import { ProfileSkeleton } from '@/components/ui/Skeletons';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  displayName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  location: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(500).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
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

const PROFILE_TABS = [
  { id: 'personal', label: 'Personal & Professional', Icon: UserIcon },
  { id: 'security', label: 'Security & Sessions', Icon: Shield },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'appearance', label: 'Appearance', Icon: Palette },
  { id: 'activity', label: 'My Activity', Icon: Activity },
];

const API_ORIGIN = (import.meta.env.VITE_SOCKET_URL || '').replace(/\/$/, '');

export function ProfilePage() {
  const { user, setUser, initializing, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('personal');
  const [sessions, setSessions] = useState([]);
  const [activityData, setActivityData] = useState(null);
  const [notifPrefsDraft, setNotifPrefsDraft] = useState(null);
  const [appearPrefsDraft, setAppearPrefsDraft] = useState(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);

  const notifPrefs = notifPrefsDraft ?? user?.notificationPreferences ?? {};
  const appearPrefs = appearPrefsDraft ?? user?.appearancePreferences ?? {};

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    values: {
      name: user?.name || '',
      displayName: user?.displayName || '',
      phone: user?.phone || '',
      location: user?.location || '',
      bio: user?.bio || '',
      jobTitle: user?.jobTitle || '',
      department: user?.department || '',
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

  useEffect(() => {
    if (!user) return;
    if (activeTab === 'security') {
      profileApi
        .listSessions()
        .then((res) => setSessions(res.data?.items || []))
        .catch(() => {});
    } else if (activeTab === 'activity') {
      profileApi
        .getActivity()
        .then((res) => setActivityData(res.data || null))
        .catch(() => {});
    }
  }, [activeTab, user]);

  const onSaveProfile = async (values) => {
    try {
      const res = await profileApi.update(values);
      setUser(res.data.user);
      toast.success('Profile updated', 'Your personal details have been saved.');
    } catch (err) {
      toast.error('Update failed', err.message);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    setUploadingAvatar(true);
    try {
      const res = await profileApi.uploadAvatar(formData);
      setUser(res.data.user);
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error('Upload failed', err.message);
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const onChangePassword = async (values) => {
    try {
      const res = await profileApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setUser(res.data.user);
      passwordForm.reset();
      toast.success(
        'Password updated',
        'Previous sessions were revoked and your current session was refreshed.'
      );
      const sessRes = await profileApi.listSessions();
      setSessions(sessRes.data?.items || []);
    } catch (err) {
      toast.error('Password change failed', err.message);
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      await profileApi.revokeSession(id);
      setSessions((prev) => prev.filter((s) => s._id !== id));
      toast.success('Session revoked');
    } catch (err) {
      toast.error('Failed to revoke session', err.message);
    }
  };

  const handleRevokeAll = async () => {
    try {
      await profileApi.revokeAllSessions();
      toast.success('All sessions revoked', 'Signing out from all devices.');
      await logout();
    } catch (err) {
      toast.error('Failed to revoke sessions', err.message);
    }
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      const res = await profileApi.updatePreferences({
        notificationPreferences: notifPrefs,
        appearancePreferences: appearPrefs,
      });
      setNotifPrefsDraft(res.data.notificationPreferences);
      setAppearPrefsDraft(res.data.appearancePreferences);
      if (appearPrefs.theme === 'light' || appearPrefs.theme === 'dark') {
        setTheme(appearPrefs.theme);
      }
      toast.success('Preferences saved');
    } catch (err) {
      toast.error('Unable to save preferences', err.message);
    } finally {
      setSavingPrefs(false);
    }
  };

  if (initializing || !user) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Profile & Account Center"
          description="Manage your profile, security sessions, notification preferences, and activity."
        />
        <ProfileSkeleton />
      </div>
    );
  }

  const avatarSrc = user.avatar
    ? user.avatar.startsWith('http')
      ? user.avatar
      : `${API_ORIGIN}${user.avatar}`
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile & Account Center"
        description="Manage personal details, security sessions, notification rules, and workspace preferences."
      />

      {/* Profile Summary Header */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 overflow-hidden rounded-2xl border border-border bg-surface-muted flex items-center justify-center text-lg font-bold text-navy">
              {avatarSrc ? (
                <img src={avatarSrc} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                user.name?.slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-navy">{user.name}</h2>
                <RoleBadge role={user.role} />
                <Badge>{user.status}</Badge>
              </div>
              <p className="text-xs text-ink-muted">
                {user.email} · {user.jobTitle || 'Team Member'} ({user.department || 'General'})
              </p>
              <div className="mt-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Change Photo
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-ink-muted">Last Login</p>
              <p className="font-medium text-navy">{formatDateTime(user.lastLoginAt)}</p>
            </div>
            <div>
              <p className="text-ink-muted">Account Created</p>
              <p className="font-medium text-navy">{formatDateTime(user.createdAt)}</p>
            </div>
            <div>
              <p className="text-ink-muted">Email Verified</p>
              <p className="font-medium text-navy">{user.emailVerified ? 'Verified' : 'Pending'}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Settings Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
        {PROFILE_TABS.map(({ id, label, Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selected
                  ? 'bg-primary text-primary-contrast'
                  : 'border border-border bg-surface text-secondary hover:text-navy'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Personal + Read-Only Professional & Account Info */}
      {activeTab === 'personal' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <h3 className="border-b border-border pb-3 text-base font-semibold text-navy">
              Personal Information
            </h3>
            <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="prof-name"
                  label="Full Name"
                  required
                  error={profileForm.formState.errors.name?.message}
                >
                  <Input id="prof-name" {...profileForm.register('name')} />
                </FormField>
                <FormField id="prof-display" label="Display Name">
                  <Input id="prof-display" {...profileForm.register('displayName')} />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="prof-phone" label="Phone Number">
                  <Input id="prof-phone" {...profileForm.register('phone')} />
                </FormField>
                <FormField id="prof-loc" label="Location">
                  <Input id="prof-loc" placeholder="Mumbai, India" {...profileForm.register('location')} />
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="prof-title" label="Job Title">
                  <Input id="prof-title" {...profileForm.register('jobTitle')} />
                </FormField>
                <FormField id="prof-dept" label="Department">
                  <Input id="prof-dept" {...profileForm.register('department')} />
                </FormField>
              </div>

              <FormField id="prof-bio" label="Bio">
                <Input id="prof-bio" placeholder="Short role summary..." {...profileForm.register('bio')} />
              </FormField>

              <div className="flex justify-end">
                <Button type="submit" loading={profileForm.formState.isSubmitting}>
                  Save Personal Information
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-6 lg:col-span-5">
            <Card className="p-6 space-y-3 text-xs">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Briefcase className="h-4 w-4 text-secondary" />
                <h3 className="text-base font-semibold text-navy">Professional Details</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-ink-muted">Assigned Role (Read-Only)</p>
                  <p className="mt-0.5 font-semibold text-navy">{user.role}</p>
                </div>
                <div>
                  <p className="text-ink-muted">Account Status</p>
                  <p className="mt-0.5 font-semibold text-navy">{user.status}</p>
                </div>
                <div>
                  <p className="text-ink-muted">Team</p>
                  <p className="mt-0.5 font-semibold text-navy">{user.teamId?.name || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-ink-muted">Reporting Manager</p>
                  <p className="mt-0.5 font-semibold text-navy">{user.managerId?.name || 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-ink-muted">Employee ID</p>
                  <p className="mt-0.5 font-semibold text-navy">{user.employeeId || '—'}</p>
                </div>
                <div>
                  <p className="text-ink-muted">Activated At</p>
                  <p className="mt-0.5 font-semibold text-navy">{formatDateTime(user.activatedAt)}</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {/* Tab 2: Security & Active Sessions */}
      {activeTab === 'security' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-5">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <KeyRound className="h-4 w-4 text-secondary" />
              <h3 className="text-base font-semibold text-navy">Change Password</h3>
            </div>
            <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="mt-4 space-y-4">
              <FormField
                id="sec-cur"
                label="Current Password"
                required
                error={passwordForm.formState.errors.currentPassword?.message}
              >
                <Input id="sec-cur" type="password" {...passwordForm.register('currentPassword')} />
              </FormField>
              <FormField
                id="sec-new"
                label="New Password"
                required
                error={passwordForm.formState.errors.newPassword?.message}
              >
                <Input id="sec-new" type="password" {...passwordForm.register('newPassword')} />
              </FormField>
              <FormField
                id="sec-conf"
                label="Confirm New Password"
                required
                error={passwordForm.formState.errors.confirmPassword?.message}
              >
                <Input id="sec-conf" type="password" {...passwordForm.register('confirmPassword')} />
              </FormField>
              <Button type="submit" loading={passwordForm.formState.isSubmitting} className="w-full">
                Update Password &amp; Revoke Old Sessions
              </Button>
            </form>
          </Card>

          <Card className="p-6 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4 text-secondary" />
                <h3 className="text-base font-semibold text-navy">Active Sessions</h3>
              </div>
              <Button size="sm" variant="danger" onClick={handleRevokeAll}>
                <LogOut className="h-3.5 w-3.5" />
                Logout From All Devices
              </Button>
            </div>

            <div className="space-y-2 text-xs">
              {sessions.length === 0 ? (
                <p className="text-ink-muted">No active tracked sessions found.</p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-app-bg px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy">
                        {s.userAgent || 'Browser Session'} {s.isCurrent ? '(Current)' : ''}
                      </p>
                      <p className="text-ink-muted">
                        Last active: {formatDateTime(s.lastActiveAt)} · IP: {s.ip || '—'}
                      </p>
                    </div>
                    {!s.isCurrent ? (
                      <Button size="sm" variant="secondary" onClick={() => handleRevokeSession(s._id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                        Revoke
                      </Button>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {/* Tab 3: Notification Preferences */}
      {activeTab === 'notifications' ? (
        <Card className="p-6 space-y-4">
          <div className="border-b border-border pb-3">
            <h3 className="text-base font-semibold text-navy">Notification Preferences</h3>
            <p className="text-xs text-ink-muted">
              Security-critical alerts remain enforced enabled to protect account integrity.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            {[
              { key: 'inApp', label: 'In-App Notifications' },
              { key: 'email', label: 'Email Notifications (when SMTP configured)' },
              { key: 'newLead', label: 'New Lead Alerts' },
              { key: 'highIntent', label: 'High-Intent Company Alerts' },
              { key: 'taskReminder', label: 'Task Reminders' },
              { key: 'dueDateReminder', label: 'Due-Date Reminders' },
              { key: 'campaign', label: 'Campaign Notifications' },
              { key: 'teamAssignment', label: 'Team Assignment Alerts' },
              { key: 'securityAlerts', label: 'Security Alerts (Required)', locked: true },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-app-bg px-3.5 py-3 cursor-pointer"
              >
                <span className="font-medium text-navy">{item.label}</span>
                <input
                  type="checkbox"
                  disabled={item.locked}
                  checked={item.locked ? true : Boolean(notifPrefs[item.key])}
                  onChange={(e) =>
                    setNotifPrefsDraft((p) => ({
                      ...(p ?? user?.notificationPreferences ?? {}),
                      [item.key]: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-primary"
                />
              </label>
            ))}
          </div>
          <div className="flex justify-end">
            <Button onClick={handleSavePreferences} loading={savingPrefs}>
              Save Notification Preferences
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Tab 4: Appearance & Preferences */}
      {activeTab === 'appearance' ? (
        <Card className="p-6 space-y-5">
          <h3 className="border-b border-border pb-3 text-base font-semibold text-navy">
            Appearance &amp; Workspace Preferences
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="ap-theme" label="Theme Mode">
              <Select
                id="ap-theme"
                value={appearPrefs.theme || theme}
                onChange={(e) =>
                  setAppearPrefsDraft((p) => ({
                    ...(p ?? user?.appearancePreferences ?? {}),
                    theme: e.target.value,
                  }))
                }
              >
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
                <option value="system">System Default</option>
              </Select>
            </FormField>

            <FormField id="ap-range" label="Default Analytics Date Range">
              <Select
                id="ap-range"
                value={appearPrefs.defaultDateRange || '30d'}
                onChange={(e) =>
                  setAppearPrefsDraft((p) => ({
                    ...(p ?? user?.appearancePreferences ?? {}),
                    defaultDateRange: e.target.value,
                  }))
                }
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
              </Select>
            </FormField>

            <FormField id="ap-density" label="Table Density">
              <Select
                id="ap-density"
                value={appearPrefs.tableDensity || 'comfortable'}
                onChange={(e) =>
                  setAppearPrefsDraft((p) => ({
                    ...(p ?? user?.appearancePreferences ?? {}),
                    tableDensity: e.target.value,
                  }))
                }
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="ap-tz" label="Time Zone">
              <Input
                id="ap-tz"
                value={appearPrefs.timezone || 'Asia/Kolkata'}
                onChange={(e) =>
                  setAppearPrefsDraft((p) => ({
                    ...(p ?? user?.appearancePreferences ?? {}),
                    timezone: e.target.value,
                  }))
                }
              />
            </FormField>
            <FormField id="ap-lang" label="Preferred Language">
              <Input
                id="ap-lang"
                value={appearPrefs.language || 'en-US'}
                onChange={(e) =>
                  setAppearPrefsDraft((p) => ({
                    ...(p ?? user?.appearancePreferences ?? {}),
                    language: e.target.value,
                  }))
                }
              />
            </FormField>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSavePreferences} loading={savingPrefs}>
              Save Appearance Preferences
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Tab 5: Personal Activity */}
      {activeTab === 'activity' ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 space-y-3">
            <h3 className="border-b border-border pb-3 text-base font-semibold text-navy">
              Recent Login History
            </h3>
            <div className="space-y-2 text-xs">
              {(activityData?.loginHistory || []).length === 0 ? (
                <p className="text-ink-muted">No login events recorded yet.</p>
              ) : (
                activityData.loginHistory.map((ev, i) => (
                  <div
                    key={`${ev.at}-${i}`}
                    className="flex items-center justify-between rounded-lg border border-border bg-app-bg px-3 py-2"
                  >
                    <span className="font-medium text-navy">
                      {ev.outcome} · {ev.note || 'Sign in'}
                    </span>
                    <span className="text-ink-muted">{formatDateTime(ev.at)}</span>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="border-b border-border pb-3 text-base font-semibold text-navy">
              Recent Assigned CRM Records
            </h3>
            <div className="space-y-2 text-xs">
              {(activityData?.leads || []).map((l) => (
                <div key={l._id} className="flex justify-between rounded-lg border border-border bg-app-bg px-3 py-2">
                  <span className="font-medium text-navy">Lead: {l.title}</span>
                  <Badge>{l.status}</Badge>
                </div>
              ))}
              {(activityData?.tasks || []).map((t) => (
                <div key={t._id} className="flex justify-between rounded-lg border border-border bg-app-bg px-3 py-2">
                  <span className="font-medium text-navy">Task: {t.title}</span>
                  <Badge>{t.status}</Badge>
                </div>
              ))}
              {!activityData?.leads?.length && !activityData?.tasks?.length ? (
                <p className="text-ink-muted">No recent CRM activity found.</p>
              ) : null}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
