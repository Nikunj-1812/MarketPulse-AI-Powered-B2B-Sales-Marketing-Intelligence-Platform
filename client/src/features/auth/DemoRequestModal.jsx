import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { demoRequestsApi } from '@/services/demoRequests.api';
import { useToast } from '@/app/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField, Input, Textarea } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

export function DemoRequestModal({ open, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({
    requesterName: '',
    email: '',
    companyName: '',
    phone: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const handleClose = () => {
    setError('');
    setConfirmation(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.requesterName.trim() || !form.email.trim() || !form.companyName.trim()) {
      setError('Please enter your name, work email, and company name.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await demoRequestsApi.submit({
        requesterName: form.requesterName.trim(),
        email: form.email.trim(),
        companyName: form.companyName.trim(),
        phone: form.phone.trim(),
        message: form.message.trim(),
      });
      setConfirmation(res.data);
      toast.success('Demo request sent', 'Routed directly to the designated MarketPulse Administrator.');
      setForm({ requesterName: '', email: '', companyName: '', phone: '', message: '' });
    } catch (err) {
      setError(err.message || 'Unable to submit Demo Access request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="Request Live Demo Access" size="md">
      {confirmation ? (
        <div className="space-y-4 py-2 text-sm">
          <div className="flex items-start gap-3 rounded-xl border border-border bg-app-bg p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-navy" />
            <div className="space-y-1">
              <p className="font-semibold text-navy">Demo Access Request Received</p>
              <p className="text-xs leading-relaxed text-secondary">
                {confirmation.message}
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <p className="text-xs text-secondary">
            Submit your contact details and requirements. Demo Access requests are routed directly
            to our designated Administrator rather than the regular user signup approval queue.
          </p>

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-danger-bg px-3 py-2 text-xs font-medium text-danger"
            >
              {error}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="dr-name" label="Your Name" required>
              <Input
                id="dr-name"
                required
                placeholder="Rohan Mehta"
                value={form.requesterName}
                onChange={(e) => setForm((p) => ({ ...p, requesterName: e.target.value }))}
              />
            </FormField>
            <FormField id="dr-email" label="Work Email" required>
              <Input
                id="dr-email"
                type="email"
                required
                placeholder="rohan@company.example.com"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="dr-company" label="Company Name" required>
              <Input
                id="dr-company"
                required
                placeholder="Zaveri Jewels Pvt Ltd"
                value={form.companyName}
                onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
              />
            </FormField>
            <FormField id="dr-phone" label="Phone Number">
              <Input
                id="dr-phone"
                placeholder="+91 98200 12345"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </FormField>
          </div>

          <FormField id="dr-msg" label="Requirements / Message">
            <Textarea
              id="dr-msg"
              rows={3}
              placeholder="Tell us about your team size, target accounts, or demo focus..."
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              <Send className="h-3.5 w-3.5" />
              Submit Demo Request
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
