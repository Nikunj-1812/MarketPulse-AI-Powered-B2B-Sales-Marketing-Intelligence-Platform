import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/app/providers/AuthProvider';
import { LEAD_SOURCES, LEAD_STATUSES, ROLES } from '@/lib/constants';
import { toDateInputValue } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import {
  ControlledSelect,
  FormField,
  Input,
  Textarea,
} from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

const leadSchema = z.object({
  title: z.string().trim().min(2, 'Opportunity title is required'),
  companyId: z.string().trim().min(1, 'Select a company'),
  contactId: z.string().optional(),
  assignedTo: z.string().optional(),
  source: z.enum(LEAD_SOURCES),
  status: z.enum(LEAD_STATUSES),
  estimatedValue: z.coerce.number().min(0, 'Value cannot be negative'),
  followUpAt: z.string().optional(),
  lostReason: z.string().max(500).optional(),
  note: z.string().max(2000).optional(),
});

export function LeadFormModal({
  open,
  onClose,
  onSubmitLead,
  initialData = null,
  companies = [],
  contacts = [],
  salesUsers = [],
  defaultCompanyId = '',
}) {
  const { user } = useAuth();
  const canAssignOthers = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user?.role);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      title: '',
      companyId: defaultCompanyId || '',
      contactId: '',
      assignedTo: '',
      source: 'Outbound Sales',
      status: 'New',
      estimatedValue: 500000,
      followUpAt: '',
      lostReason: '',
      note: '',
    },
  });

  const selectedCompanyId = useWatch({ control, name: 'companyId' });
  const selectedStatus = useWatch({ control, name: 'status' });

  const companyContacts = contacts.filter(
    (c) => String(c.companyId?._id || c.companyId) === String(selectedCompanyId)
  );

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      reset({
        title: initialData.title || '',
        companyId: initialData.companyId?._id || initialData.companyId || '',
        contactId: initialData.contactId?._id || initialData.contactId || '',
        assignedTo: initialData.assignedTo?._id || initialData.assignedTo || '',
        source: initialData.source || 'Outbound Sales',
        status: initialData.status || 'New',
        estimatedValue: initialData.estimatedValue ?? 0,
        followUpAt: toDateInputValue(initialData.followUpAt),
        lostReason: initialData.lostReason || '',
        note: '',
      });
    } else {
      reset({
        title: '',
        companyId: defaultCompanyId || companies[0]?._id || '',
        contactId: '',
        assignedTo: user?.role === ROLES.SALES_REP ? user._id : '',
        source: 'Outbound Sales',
        status: 'New',
        estimatedValue: 500000,
        followUpAt: '',
        lostReason: '',
        note: '',
      });
    }
  }, [open, initialData, defaultCompanyId, companies, user, reset]);

  const submitHandler = async (values) => {
    await onSubmitLead({
      ...values,
      contactId: values.contactId || null,
      assignedTo: canAssignOthers ? values.assignedTo || null : undefined,
      followUpAt: values.followUpAt
        ? new Date(values.followUpAt).toISOString()
        : null,
      note: values.note?.trim() || undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Update Sales Lead' : 'Create Sales Lead'}
      description="Track opportunity stage, estimated value, representative assignment, and follow-up schedule."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit(submitHandler)} className="space-y-4">
        <FormField
          id="ld-title"
          label="Lead / Opportunity Title"
          required
          error={errors.title?.message}
        >
          <Input
            id="ld-title"
            placeholder="e.g. Zaveri Heritage — Enterprise Manufacturing ERP"
            error={errors.title?.message}
            {...register('title')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="ld-company"
            label="Company Account"
            required
            error={errors.companyId?.message}
          >
            <ControlledSelect
              id="ld-company"
              control={control}
              name="companyId"
              disabled={Boolean(initialData)}
              error={errors.companyId?.message}
            >
              <option value="">Select company...</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </ControlledSelect>
          </FormField>

          <FormField id="ld-contact" label="Primary Contact">
            <ControlledSelect id="ld-contact" control={control} name="contactId">
              <option value="">None selected</option>
              {companyContacts.map((ct) => (
                <option key={ct._id} value={ct._id}>
                  {ct.firstName} {ct.lastName} ({ct.designation})
                </option>
              ))}
            </ControlledSelect>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="ld-status" label="Pipeline Stage" required>
            <ControlledSelect id="ld-status" control={control} name="status">
              {LEAD_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </ControlledSelect>
          </FormField>

          <FormField id="ld-source" label="Lead Source" required>
            <ControlledSelect id="ld-source" control={control} name="source">
              {LEAD_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </ControlledSelect>
          </FormField>

          <FormField
            id="ld-value"
            label="Estimated Value (INR)"
            required
            error={errors.estimatedValue?.message}
          >
            <Input
              id="ld-value"
              type="number"
              min="0"
              step="10000"
              error={errors.estimatedValue?.message}
              {...register('estimatedValue')}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {canAssignOthers ? (
            <FormField id="ld-assignee" label="Assigned Representative">
              <ControlledSelect id="ld-assignee" control={control} name="assignedTo">
                <option value="">Unassigned</option>
                {salesUsers.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </ControlledSelect>
            </FormField>
          ) : null}

          <FormField id="ld-followup" label="Next Follow-Up Date">
            <Input
              id="ld-followup"
              type="date"
              {...register('followUpAt')}
            />
          </FormField>
        </div>

        {selectedStatus === 'Lost' ? (
          <FormField id="ld-lost" label="Lost Reason">
            <Input
              id="ld-lost"
              placeholder="Budget deferred / selected competitor"
              {...register('lostReason')}
            />
          </FormField>
        ) : null}

        <FormField
          id="ld-note"
          label={initialData ? 'Append Interaction Note' : 'Initial Note'}
        >
          <Textarea
            id="ld-note"
            rows={2}
            placeholder="Record discovery notes, call summary, or next action..."
            {...register('note')}
          />
        </FormField>

        <div className="flex justify-end gap-2.5 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {initialData ? 'Save Lead' : 'Create Lead'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
