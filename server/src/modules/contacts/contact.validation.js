import { z } from 'zod';

export const createContactSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine(
      (val) => !val || /^[+\d\s()-]{6,30}$/.test(val),
      'Please enter a valid phone number'
    )
    .optional()
    .default(''),
  designation: z.string().trim().min(2, 'Designation is required').max(120),
  companyId: z.string().trim().min(1, 'Company selection is required'),
});

export const updateContactSchema = createContactSchema.partial();

export const bulkDeleteContactsSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one contact')
    .max(50, 'Cannot delete more than 50 contacts at once'),
});
