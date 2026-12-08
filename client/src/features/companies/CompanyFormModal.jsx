import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { COMPANY_SIZES, COMPANY_STATUSES } from '@/lib/constants';
import { Button } from '@/components/ui/Button';
import { ControlledSelect, FormField, Input } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

const companyFormSchema = z.object({
  name: z.string().trim().min(2, 'Company name is required'),
  website: z.string().trim().max(255).optional(),
  industry: z.string().trim().min(2, 'Industry is required'),
  location: z.string().trim().min(2, 'Location is required'),
  employeeCount: z.coerce.number().int().min(1, 'At least 1 employee required'),
  annualRevenue: z.coerce.number().min(0, 'Revenue must be 0 or greater'),
  size: z.enum(COMPANY_SIZES),
  status: z.enum(COMPANY_STATUSES),
  assignedTo: z.string().optional(),
});

export function CompanyFormModal({
  open,
  onClose,
  onSubmitCompany,
  initialData = null,
  salesUsers = [],
}) {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      name: '',
      website: '',
      industry: 'Jewellery Manufacturing',
      location: 'Mumbai, India',
      employeeCount: 50,
      annualRevenue: 25000000,
      size: 'Medium',
      status: 'Prospect',
      assignedTo: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      reset({
        name: initialData.name || '',
        website: initialData.website || '',
        industry: initialData.industry || 'Jewellery Manufacturing',
        location: initialData.location || '',
        employeeCount: initialData.employeeCount ?? 50,
        annualRevenue: initialData.annualRevenue ?? 0,
        size: initialData.size || 'Medium',
        status: initialData.status || 'Prospect',
        assignedTo:
          initialData.assignedTo?._id || initialData.assignedTo || '',
      });
    } else {
      reset({
        name: '',
        website: '',
        industry: 'Jewellery Manufacturing',
        location: 'Mumbai, India',
        employeeCount: 50,
        annualRevenue: 25000000,
        size: 'Medium',
        status: 'Prospect',
        assignedTo: '',
      });
    }
  }, [open, initialData, reset]);

  const submitHandler = async (values) => {
    await onSubmitCompany({
      ...values,
      assignedTo: values.assignedTo || null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit Company Account' : 'Add Target Company'}
      description="Maintain accurate firmographics for ABM prioritization and campaign targeting."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit(submitHandler)} className="space-y-4">
        <FormField
          id="comp-name"
          label="Company Name"
          required
          error={errors.name?.message}
        >
          <Input
            id="comp-name"
            placeholder="e.g. Zaveri Heritage Jewels Pvt Ltd"
            error={errors.name?.message}
            {...register('name')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="comp-industry"
            label="Industry Segment"
            required
            error={errors.industry?.message}
          >
            <Input
              id="comp-industry"
              placeholder="Jewellery Manufacturing"
              error={errors.industry?.message}
              {...register('industry')}
            />
          </FormField>

          <FormField
            id="comp-location"
            label="Location (City / Country)"
            required
            error={errors.location?.message}
          >
            <Input
              id="comp-location"
              placeholder="Mumbai, India"
              error={errors.location?.message}
              {...register('location')}
            />
          </FormField>
        </div>

        <FormField
          id="comp-website"
          label="Website URL"
          error={errors.website?.message}
        >
          <Input
            id="comp-website"
            placeholder="https://company.example.com"
            {...register('website')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="comp-emp"
            label="Approximate Employee Count"
            required
            error={errors.employeeCount?.message}
          >
            <Input
              id="comp-emp"
              type="number"
              min="1"
              error={errors.employeeCount?.message}
              {...register('employeeCount')}
            />
          </FormField>

          <FormField
            id="comp-rev"
            label="Estimated Annual Revenue (INR)"
            required
            error={errors.annualRevenue?.message}
          >
            <Input
              id="comp-rev"
              type="number"
              min="0"
              step="100000"
              error={errors.annualRevenue?.message}
              {...register('annualRevenue')}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="comp-size" label="Company Size" required>
            <ControlledSelect id="comp-size" control={control} name="size">
              {COMPANY_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </ControlledSelect>
          </FormField>

          <FormField id="comp-status" label="Account Status" required>
            <ControlledSelect id="comp-status" control={control} name="status">
              {COMPANY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </ControlledSelect>
          </FormField>

          <FormField id="comp-owner" label="Account Owner">
            <ControlledSelect id="comp-owner" control={control} name="assignedTo">
              <option value="">Unassigned</option>
              {salesUsers.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role === 'Sales Representative' ? 'Rep' : u.role})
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
            {initialData ? 'Save Changes' : 'Create Company'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
