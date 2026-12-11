import { useState } from 'react';
import { Plus, UserPlus, X } from 'lucide-react';
import { teamsApi } from '@/services/teams.api';
import { useToast } from '@/app/providers/ToastProvider';
import { Badge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/FeedbackStates';
import { FormField, Input, Select } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

export function TeamsTab({ teams, users, onRefresh }) {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    department: 'Sales',
    description: '',
    managerId: '',
  });
  const [addingMemberTo, setAddingMemberTo] = useState({});

  const activeUsers = users.filter((u) => u.status === 'Active');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await teamsApi.create({
        ...form,
        managerId: form.managerId || null,
      });
      toast.success('Team created', form.name);
      setModalOpen(false);
      setForm({ name: '', department: 'Sales', description: '', managerId: '' });
      onRefresh();
    } catch (err) {
      toast.error('Failed to create team', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (teamId) => {
    const userId = addingMemberTo[teamId];
    if (!userId) return;
    try {
      await teamsApi.addMember(teamId, userId);
      toast.success('Member added', 'Team membership updated.');
      setAddingMemberTo((p) => ({ ...p, [teamId]: '' }));
      onRefresh();
    } catch (err) {
      toast.error('Unable to add member', err.message);
    }
  };

  const handleRemoveMember = async (teamId, userId) => {
    try {
      await teamsApi.removeMember(teamId, userId);
      toast.success('Member removed');
      onRefresh();
    } catch (err) {
      toast.error('Unable to remove member', err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-navy">Teams &amp; Reporting Hierarchy</h2>
          <p className="text-xs text-ink-muted">
            Group sales and marketing members under designated managers.
          </p>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Team
        </Button>
      </div>

      {teams.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            title="No teams configured"
            description="Create a team to organize sales territories and reporting managers."
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {teams.map((t) => (
            <Card key={t._id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h3 className="text-base font-semibold text-navy">{t.name}</h3>
                  <p className="text-xs text-ink-muted">
                    {t.department} · Manager:{' '}
                    <strong className="text-ink">{t.managerId?.name || 'Unassigned'}</strong>
                  </p>
                  {t.description ? (
                    <p className="mt-1 text-xs text-secondary">{t.description}</p>
                  ) : null}
                </div>
                <Badge>{t.members?.length || 0} members</Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {(t.members || []).map((m) => (
                  <span
                    key={m._id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-app-bg px-2.5 py-1 text-xs text-ink"
                  >
                    <span>{m.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(t._id, m._id)}
                      aria-label={`Remove ${m.name} from ${t.name}`}
                      className="text-ink-muted hover:text-danger"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Select
                  aria-label={`Select user to add to ${t.name}`}
                  value={addingMemberTo[t._id] || ''}
                  onChange={(e) =>
                    setAddingMemberTo((p) => ({ ...p, [t._id]: e.target.value }))
                  }
                  className="h-9 flex-1 text-xs"
                >
                  <option value="">Add team member...</option>
                  {activeUsers
                    .filter((u) => !(t.members || []).some((m) => m._id === u._id))
                    .map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                </Select>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!addingMemberTo[t._id]}
                  onClick={() => handleAddMember(t._id)}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Team" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField id="team-name" label="Team Name" required>
            <Input
              id="team-name"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="West India Enterprise Sales"
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="team-dept" label="Department">
              <Input
                id="team-dept"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
              />
            </FormField>
            <FormField id="team-mgr" label="Team Manager">
              <Select
                id="team-mgr"
                value={form.managerId}
                onChange={(e) => setForm((p) => ({ ...p, managerId: e.target.value }))}
              >
                <option value="">Unassigned</option>
                {activeUsers.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField id="team-desc" label="Description">
            <Input
              id="team-desc"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create Team
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
