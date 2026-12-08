import { useState } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import { formatDateTime } from '@/lib/formatters';
import { LeadStatusBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

export function LeadNotesModal({ open, onClose, lead, canEdit, onAddNote }) {
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  if (!lead) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    try {
      await onAddNote(lead._id, content.trim());
      setContent('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={lead.title}
      description={`Account: ${lead.companyId?.name || '—'} · Owner: ${
        lead.assignedTo?.name || 'Unassigned'
      }`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg bg-surface-muted p-3 text-xs">
          <span className="font-medium text-secondary">Current Stage</span>
          <LeadStatusBadge status={lead.status} />
        </div>

        <div>
          <h3 className="text-xs font-semibold text-navy">
            Notes &amp; Interaction Log ({lead.notes?.length || 0})
          </h3>
          {lead.notes?.length ? (
            <ul className="mt-2 max-h-60 space-y-2.5 overflow-y-auto">
              {[...lead.notes].reverse().map((n) => (
                <li
                  key={n._id || n.createdAt}
                  className="rounded-lg border border-border bg-app-bg/60 p-3 text-xs"
                >
                  <p className="text-ink">{n.content}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {n.authorName || 'Team Member'} · {formatDateTime(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-ink-muted">
              No interaction notes recorded yet.
            </p>
          )}
        </div>

        {canEdit ? (
          <form onSubmit={handleSubmit} className="space-y-2.5 border-t border-border pt-3">
            <label htmlFor="new-lead-note" className="block text-xs font-medium text-secondary">
              Add New Interaction Note
            </label>
            <Textarea
              id="new-lead-note"
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Summarize call outcome, pricing feedback, or next step..."
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                loading={saving}
                disabled={!content.trim()}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Save Note
              </Button>
            </div>
          </form>
        ) : null}
      </div>
    </Modal>
  );
}
