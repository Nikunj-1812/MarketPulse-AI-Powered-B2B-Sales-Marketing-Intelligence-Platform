import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { ControlledSelect, FormField, Input } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

const contactFormSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().max(30).optional(),
  designation: z.string().trim().min(2, 'Designation / job title is required'),
  companyId: z.string().trim().min(1, 'Select an associated company'),
});

export function ContactFormModal({
  open,
  onClose,
  onSubmitContact,
  initialData = null,
  companies = [],
  defaultCompanyId = '',
}) {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      designation: '',
      companyId: defaultCompanyId || '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      reset({
        firstName: initialData.firstName || '',
        lastName: initialData.lastName || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        designation: initialData.designation || '',
        companyId:
          initialData.companyId?._id ||
          initialData.companyId ||
          defaultCompanyId ||
          '',
      });
    } else {
      reset({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        designation: '',
        companyId: defaultCompanyId || companies[0]?._id || '',
      });
    }
  }, [open, initialData, defaultCompanyId, companies, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit Contact' : 'Add Stakeholder Contact'}
      description="Link decision-makers and buyers to their parent company account."
    >
      <form onSubmit={handleSubmit(onSubmitContact)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="ct-first"
            label="First Name"
            required
            error={errors.firstName?.message}
          >
            <Input
              id="ct-first"
              placeholder="Rahul"
              error={errors.firstName?.message}
              {...register('firstName')}
            />
          </FormField>

          <FormField
            id="ct-last"
            label="Last Name"
            required
            error={errors.lastName?.message}
          >
            <Input
              id="ct-last"
              placeholder="Sharma"
              error={errors.lastName?.message}
              {...register('lastName')}
            />
          </FormField>
        </div>

        <FormField
          id="ct-company"
          label="Company Account"
          required
          error={errors.companyId?.message}
        >
          <ControlledSelect
            id="ct-company"
            control={control}
            name="companyId"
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

        <FormField
          id="ct-designation"
          label="Designation / Job Title"
          required
          error={errors.designation?.message}
        >
          <Input
            id="ct-designation"
            placeholder="CEO / Head of ERP & IT"
            error={errors.designation?.message}
            {...register('designation')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="ct-email"
            label="Work Email"
            required
            error={errors.email?.message}
          >
            <Input
              id="ct-email"
              type="email"
              placeholder="rahul@company.example.com"
              error={errors.email?.message}
              {...register('email')}
            />
          </FormField>

          <FormField
            id="ct-phone"
            label="Phone Number"
            error={errors.phone?.message}
          >
            <Input
              id="ct-phone"
              placeholder="+91 98200 12345"
              {...register('phone')}
            />
          </FormField>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {initialData ? 'Save Contact' : 'Add Contact'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
