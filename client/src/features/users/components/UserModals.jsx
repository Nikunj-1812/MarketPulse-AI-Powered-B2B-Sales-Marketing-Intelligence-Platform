import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { ALL_ROLES } from '@/lib/constants';
import { formatDateTime } from '@/lib/formatters';
import { Badge, RoleBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { FormField, Input, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

export function TokenNoticeModal({ open, onClose, title, token, email }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size="md">
      <div className="space-y-4 text-sm">
        <p className="text-xs text-secondary">
          No SMTP/transactional email provider is currently configured in this environment.
          Share this one-time activation token directly with <strong>{email}</strong> so they can
          complete setup at <code>/activate</code>:
        </p>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-app-bg p-3 font-mono text-xs break-all text-navy">
          <span className="flex-1">{token}</span>
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <div className="flex justify-end">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}

export function ApproveUserModal({
  open,
  onClose,
  applicant,
  teams = [],
  managers = [],
  onConfirm,
  loading,
}) {
  const [role, setRole] = useState(
    () => applicant?.requestedRole || 'Sales Representative'
  );
  const [department, setDepartment] = useState(() => applicant?.department || '');
  const [teamId, setTeamId] = useState('');
  const [managerId, setManagerId] = useState('');
  const [reviewNote, setReviewNote] = useState('');

  if (!applicant) return null;

  const submit = (e) => {
    e.preventDefault();
    onConfirm({
      role,
      department,
      teamId: teamId || null,
      managerId: managerId || null,
      reviewNote,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Approve Registration Application" size="md">
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl border border-border bg-app-bg p-3.5 text-xs space-y-1">
          <p className="font-semibold text-navy">
            {applicant.name} ({applicant.email})
          </p>
          <p className="text-secondary">
            {applicant.companyName || '—'} · {applicant.jobTitle || '—'} ·{' '}
            {applicant.department || '—'}
          </p>
          {applicant.requestedRole || applicant.requestedRoleInfo ? (
            <p className="text-ink font-medium">
              Requested Role: {applicant.requestedRole || applicant.requestedRoleInfo}
            </p>
          ) : null}
          {applicant.registrationMessage ? (
            <p className="italic text-ink-muted">"{applicant.registrationMessage}"</p>
          ) : null}
        </div>

        <FormField id="app-role" label="Assign Workspace Role" required>
          <Select id="app-role" value={role} onChange={(e) => setRole(e.target.value)}>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id="app-dept" label="Department">
            <Input
              id="app-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
          </FormField>

          <FormField id="app-team" label="Assign Team">
            <Select id="app-team" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              <option value="">No team assigned</option>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField id="app-mgr" label="Reporting Manager">
          <Select id="app-mgr" value={managerId} onChange={(e) => setManagerId(e.target.value)}>
            <option value="">No manager</option>
            {managers.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} ({m.role})
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="app-note" label="Internal Review Note">
          <Input
            id="app-note"
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Optional approval note for audit history"
          />
        </FormField>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Approve &amp; Issue Activation Token
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function RejectUserModal({ open, onClose, applicant, onConfirm, loading }) {
  const [reason, setReason] = useState('');
  const [reviewNote, setReviewNote] = useState('');

  if (!applicant) return null;

  const submit = (e) => {
    e.preventDefault();
    if (reason.trim().length < 3) return;
    onConfirm({ reason: reason.trim(), reviewNote: reviewNote.trim() });
  };

  return (
    <Modal open={open} onClose={onClose} title="Reject Registration Application" size="md">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-xs text-secondary">
          Rejecting <strong>{applicant.name}</strong> ({applicant.email}) blocks login and
          activation. Rejected records are preserved for audit review and can be restored later by
          an Admin.
        </p>

        <FormField id="rej-reason" label="Rejection Reason" required>
          <Input
            id="rej-reason"
            required
            minLength={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Unrecognized company domain"
          />
        </FormField>

        <FormField id="rej-note" label="Internal Note (Optional)">
          <Input
            id="rej-note"
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Internal compliance remarks"
          />
        </FormField>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={loading}>
            Confirm Rejection
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function UserFormModal({
  open,
  onClose,
  editingUser,
  teams = [],
  managers = [],
  onSave,
  loading,
}) {
  const [form, setForm] = useState(() => ({
    name: editingUser?.name || '',
    email: editingUser?.email || '',
    phone: editingUser?.phone || '',
    companyName: editingUser?.companyName || '',
    jobTitle: editingUser?.jobTitle || '',
    department: editingUser?.department || '',
    employeeId: editingUser?.employeeId || '',
    role: editingUser?.role || 'Sales Representative',
    status: editingUser?.status || 'Active',
    teamId: editingUser?.teamId?._id || editingUser?.teamId || '',
    managerId: editingUser?.managerId?._id || editingUser?.managerId || '',
  }));

  const submit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      teamId: form.teamId || null,
      managerId: form.managerId || null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingUser ? `Edit User — ${editingUser.name}` : 'Invite New User'}
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id="uf-name" label="Full Name" required>
            <Input
              id="uf-name"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </FormField>
          <FormField id="uf-email" label="Work Email" required>
            <Input
              id="uf-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <FormField id="uf-phone" label="Phone">
            <Input
              id="uf-phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </FormField>
          <FormField id="uf-job" label="Job Title">
            <Input
              id="uf-job"
              value={form.jobTitle}
              onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
            />
          </FormField>
          <FormField id="uf-dept" label="Department">
            <Input
              id="uf-dept"
              value={form.department}
              onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <FormField id="uf-role" label="Role" required>
            <Select
              id="uf-role"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField id="uf-team" label="Team">
            <Select
              id="uf-team"
              value={form.teamId}
              onChange={(e) => setForm((p) => ({ ...p, teamId: e.target.value }))}
            >
              <option value="">No team</option>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField id="uf-mgr" label="Reporting Manager">
            <Select
              id="uf-mgr"
              value={form.managerId}
              onChange={(e) => setForm((p) => ({ ...p, managerId: e.target.value }))}
            >
              <option value="">No manager</option>
              {managers
                .filter((m) => !editingUser || m._id !== editingUser._id)
                .map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.role})
                  </option>
                ))}
            </Select>
          </FormField>
        </div>

        {!editingUser ? (
          <p className="rounded-lg border border-border bg-app-bg px-3 py-2 text-xs text-secondary">
            Inviting creates an account in <strong>Approved – Awaiting Activation</strong> with a
            secure one-time activation token so the user sets their own password.
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {editingUser ? 'Save Changes' : 'Send Invitation'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function UserActivityModal({ open, onClose, activityData, loading }) {
  return (
    <Modal open={open} onClose={onClose} title="User Activity & Login History" size="lg">
      {loading || !activityData ? (
        <p className="py-6 text-center text-xs text-ink-muted">Loading user activity...</p>
      ) : (
        <div className="space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-app-bg p-3.5">
            <div>
              <p className="font-semibold text-navy">{activityData.user?.name}</p>
              <p className="text-ink-muted">{activityData.user?.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <RoleBadge role={activityData.user?.role} />
              <Badge>{activityData.user?.status}</Badge>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h4 className="mb-2 font-semibold text-navy">Recent Sign-In Events</h4>
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-border p-2.5">
                {(activityData.user?.loginHistory || []).length === 0 ? (
                  <p className="text-ink-muted">No recorded sign-in events yet.</p>
                ) : (
                  activityData.user.loginHistory.slice(0, 8).map((ev, i) => (
                    <div key={`${ev.at}-${i}`} className="flex justify-between border-b border-border/60 pb-1 last:border-0">
                      <span className="font-medium text-ink">{ev.outcome} · {ev.note || 'Auth'}</span>
                      <span className="text-ink-muted">{formatDateTime(ev.at)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="mb-2 font-semibold text-navy">Assigned Leads &amp; Tasks</h4>
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-border p-2.5">
                {(activityData.recentLeads || []).map((l) => (
                  <div key={l._id} className="flex justify-between border-b border-border/60 pb-1">
                    <span className="truncate font-medium text-ink">Lead: {l.title}</span>
                    <span className="text-ink-muted">{l.status}</span>
                  </div>
                ))}
                {(activityData.recentTasks || []).map((t) => (
                  <div key={t._id} className="flex justify-between border-b border-border/60 pb-1">
                    <span className="truncate font-medium text-ink">Task: {t.title}</span>
                    <span className="text-ink-muted">{t.status}</span>
                  </div>
                ))}
                {!activityData.recentLeads?.length && !activityData.recentTasks?.length ? (
                  <p className="text-ink-muted">No assigned leads or tasks.</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
