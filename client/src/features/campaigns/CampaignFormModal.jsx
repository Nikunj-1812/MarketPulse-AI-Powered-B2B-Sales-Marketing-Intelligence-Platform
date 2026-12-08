import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles } from 'lucide-react';
import { campaignsApi } from '@/services/operations.api';
import { CAMPAIGN_STATUSES, COMPANY_SIZES } from '@/lib/constants';
import { toDateInputValue } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import {
  ControlledSelect,
  FormField,
  Input,
  Textarea,
} from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';

const campaignSchema = z
  .object({
    name: z.string().trim().min(2, 'Campaign name is required'),
    description: z.string().trim().min(4, 'Objective / description is required'),
    targetIndustry: z.string().trim().optional(),
    targetLocation: z.string().trim().optional(),
    minimumIntentScore: z.coerce.number().min(0).max(100),
    targetSizes: z.array(z.enum(COMPANY_SIZES)).optional(),
    targetConversions: z.coerce.number().int().min(1),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    status: z.enum(CAMPAIGN_STATUSES),
  })
  .refine(
    (d) => new Date(d.endDate).getTime() >= new Date(d.startDate).getTime(),
    {
      message: 'End date must be on or after start date',
      path: ['endDate'],
    }
  );

export function CampaignFormModal({
  open,
  onClose,
  onSubmitCampaign,
  initialData = null,
}) {
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: '',
      description: '',
      targetIndustry: 'Jewellery',
      targetLocation: 'India',
      minimumIntentScore: 60,
      targetSizes: ['Medium', 'Large'],
      targetConversions: 3,
      startDate: '',
      endDate: '',
      status: 'Draft',
    },
  });

  const selectedSizes = useWatch({ control, name: 'targetSizes' }) || [];

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      reset({
        name: initialData.name || '',
        description: initialData.description || '',
        targetIndustry: initialData.targetIndustry || '',
        targetLocation: initialData.targetLocation || '',
        minimumIntentScore: initialData.minimumIntentScore ?? 0,
        targetSizes: initialData.targetSizes || [],
        targetConversions: initialData.targetConversions ?? 3,
        startDate: toDateInputValue(initialData.startDate),
        endDate: toDateInputValue(initialData.endDate),
        status: initialData.status || 'Draft',
      });
    } else {
      const today = new Date();
      const nextMonth = new Date(Date.now() + 30 * 86400 * 1000);
      reset({
        name: '',
        description: '',
        targetIndustry: 'Jewellery',
        targetLocation: 'India',
        minimumIntentScore: 60,
        targetSizes: ['Medium', 'Large'],
        targetConversions: 3,
        startDate: toDateInputValue(today),
        endDate: toDateInputValue(nextMonth),
        status: 'Active',
      });
    }
  }, [open, initialData, reset]);

  const handleClose = () => {
    setPreview(null);
    onClose();
  };

  const toggleSize = (size) => {
    const next = selectedSizes.includes(size)
      ? selectedSizes.filter((s) => s !== size)
      : [...selectedSizes, size];
    setValue('targetSizes', next, { shouldDirty: true });
  };

  const handlePreviewAudience = async () => {
    setPreviewLoading(true);
    try {
      const vals = getValues();
      const res = await campaignsApi.previewAudience({
        targetIndustry: vals.targetIndustry || '',
        targetLocation: vals.targetLocation || '',
        minimumIntentScore: Number(vals.minimumIntentScore) || 0,
        targetSizes: vals.targetSizes || [],
      });
      setPreview(res.data);
    } catch {
      setPreview(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const submitHandler = async (values) => {
    setPreview(null);
    await onSubmitCampaign({
      ...values,
      targetSizes: values.targetSizes || [],
      resyncAudience: Boolean(initialData),
    });
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={initialData ? 'Edit ABM Campaign' : 'Create ABM Campaign'}
      description="Define target audience criteria to snapshot matching companies into CampaignAccounts."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit(submitHandler)} className="space-y-4">
        <FormField
          id="cmp-name"
          label="Campaign Name"
          required
          error={errors.name?.message}
        >
          <Input
            id="cmp-name"
            placeholder="e.g. India High-Intent Jewellery ERP Q1 Drive"
            error={errors.name?.message}
            {...register('name')}
          />
        </FormField>

        <FormField
          id="cmp-desc"
          label="Objective / Description"
          required
          error={errors.description?.message}
        >
          <Textarea
            id="cmp-desc"
            rows={2}
            placeholder="Describe campaign target audience and conversion objective..."
            error={errors.description?.message}
            {...register('description')}
          />
        </FormField>

        <div className="space-y-3 rounded-lg border border-border bg-app-bg/70 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-navy">
              Target Audience Rules
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={previewLoading}
              onClick={handlePreviewAudience}
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Preview Matching Accounts
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="cmp-ind" label="Target Industry">
              <Input
                id="cmp-ind"
                placeholder="Jewellery"
                {...register('targetIndustry')}
              />
            </FormField>

            <FormField id="cmp-loc" label="Target Location">
              <Input
                id="cmp-loc"
                placeholder="India / Mumbai"
                {...register('targetLocation')}
              />
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              id="cmp-intent"
              label="Minimum Intent Score (0–100)"
              required
              error={errors.minimumIntentScore?.message}
            >
              <Input
                id="cmp-intent"
                type="number"
                min="0"
                max="100"
                {...register('minimumIntentScore')}
              />
            </FormField>

            <div>
              <span className="block text-xs font-medium text-secondary">
                Company Sizes
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {COMPANY_SIZES.map((sz) => {
                  const checked = selectedSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSize(sz)}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                        checked
                          ? 'border-primary bg-primary text-primary-contrast'
                          : 'border-border bg-surface text-secondary hover:bg-surface-muted'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {preview ? (
            <div className="rounded-md border border-border bg-primary-soft px-3 py-2 text-xs text-navy">
              Matches <strong>{preview.matchingCompaniesCount}</strong> active
              companies and <strong>{preview.estimatedContactsCount}</strong>{' '}
              stakeholder contacts.
            </div>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="cmp-start"
            label="Start Date"
            required
            error={errors.startDate?.message}
          >
            <Input
              id="cmp-start"
              type="date"
              error={errors.startDate?.message}
              {...register('startDate')}
            />
          </FormField>

          <FormField
            id="cmp-end"
            label="End Date"
            required
            error={errors.endDate?.message}
          >
            <Input
              id="cmp-end"
              type="date"
              error={errors.endDate?.message}
              {...register('endDate')}
            />
          </FormField>

          <FormField id="cmp-status" label="Status" required>
            <ControlledSelect id="cmp-status" control={control} name="status">
              {CAMPAIGN_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </ControlledSelect>
          </FormField>
        </div>

        <FormField
          id="cmp-goal"
          label="Target Converted Leads Goal"
          required
          hint="Triggers a CAMPAIGN_TARGET_REACHED notification when reached"
          error={errors.targetConversions?.message}
        >
          <Input
            id="cmp-goal"
            type="number"
            min="1"
            {...register('targetConversions')}
          />
        </FormField>

        <div className="flex justify-end gap-2.5 border-t border-border pt-4">
          <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {initialData ? 'Save Campaign' : 'Launch Campaign'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
