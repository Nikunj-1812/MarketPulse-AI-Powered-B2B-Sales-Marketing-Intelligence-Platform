import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/app/providers/AuthProvider';
import {
  ROLES,
  TASK_PRIORITIES,
  TASK_WORKFLOW_STATUSES,
} from '@/lib/constants';
import { toDateTimeLocalValue } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import {
  ControlledSelect,
  FormField,
  Input,
  Textarea,
} from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

const taskFormSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required'),
  description: z.string().max(1500).optional(),
  assignedTo: z.string().optional(),
  companyId: z.string().optional(),
  leadId: z.string().optional(),
  priority: z.enum(TASK_PRIORITIES),
  dueAt: z.string().min(1, 'Due date and time is required'),
  status: z.enum(TASK_WORKFLOW_STATUSES),
});

export function TaskFormModal({
  open,
  onClose,
  onSubmitTask,
  initialData = null,
  companies = [],
  leads = [],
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
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      assignedTo: '',
      companyId: defaultCompanyId || '',
      leadId: '',
      priority: 'Medium',
      dueAt: '',
      status: 'Pending',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      reset({
        title: initialData.title || '',
        description: initialData.description || '',
        assignedTo:
          initialData.assignedTo?._id || initialData.assignedTo || user?._id || '',
        companyId: initialData.companyId?._id || initialData.companyId || '',
        leadId: initialData.leadId?._id || initialData.leadId || '',
        priority: initialData.priority || 'Medium',
        dueAt: toDateTimeLocalValue(initialData.dueAt),
        status: initialData.workflowStatus || (initialData.status === 'Overdue' ? 'Pending' : initialData.status) || 'Pending',
      });
    } else {
      const tomorrow = new Date(Date.now() + 20 * 3600 * 1000);
      reset({
        title: '',
        description: '',
        assignedTo: user?._id || '',
        companyId: defaultCompanyId || '',
        leadId: '',
        priority: 'Medium',
        dueAt: toDateTimeLocalValue(tomorrow),
        status: 'Pending',
      });
    }
  }, [open, initialData, defaultCompanyId, user, reset]);

  const submitHandler = async (values) => {
    await onSubmitTask({
      ...values,
      assignedTo: canAssignOthers ? values.assignedTo || user?._id : undefined,
      companyId: values.companyId || null,
      leadId: values.leadId || null,
      dueAt: new Date(values.dueAt).toISOString(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit Follow-up Task' : 'Create Follow-up Task'}
      description="Tasks due within 24 hours automatically trigger due-soon notifications."
    >
      <form onSubmit={handleSubmit(submitHandler)} className="space-y-4">
        <FormField
          id="tsk-title"
          label="Task Title"
          required
          error={errors.title?.message}
        >
          <Input
            id="tsk-title"
            placeholder="e.g. Call MD to review HUID ERP proposal"
            error={errors.title?.message}
            {...register('title')}
          />
        </FormField>

        <FormField id="tsk-desc" label="Description / Context">
          <Textarea
            id="tsk-desc"
            rows={2}
            placeholder="Optional agenda or preparation notes..."
            {...register('description')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="tsk-due"
            label="Due Date & Time"
            required
            error={errors.dueAt?.message}
          >
            <Input
              id="tsk-due"
              type="datetime-local"
              error={errors.dueAt?.message}
              {...register('dueAt')}
            />
          </FormField>

          <FormField id="tsk-priority" label="Priority" required>
            <ControlledSelect id="tsk-priority" control={control} name="priority">
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </ControlledSelect>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="tsk-status" label="Workflow Status" required>
            <ControlledSelect id="tsk-status" control={control} name="status">
              {TASK_WORKFLOW_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </ControlledSelect>
          </FormField>

          {canAssignOthers ? (
            <FormField id="tsk-assignee" label="Assignee" required>
              <ControlledSelect id="tsk-assignee" control={control} name="assignedTo">
                {salesUsers.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </ControlledSelect>
            </FormField>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="tsk-company" label="Related Company">
            <ControlledSelect id="tsk-company" control={control} name="companyId">
              <option value="">None</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </ControlledSelect>
          </FormField>

          <FormField id="tsk-lead" label="Related Lead">
            <ControlledSelect id="tsk-lead" control={control} name="leadId">
              <option value="">None</option>
              {leads.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.title}
                </option>
              ))}
            </ControlledSelect>
          </FormField>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {initialData ? 'Save Task' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
