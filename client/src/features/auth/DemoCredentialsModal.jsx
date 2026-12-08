import { useEffect } from 'react';
import { ArrowRight, KeyRound, Loader2, X } from 'lucide-react';
import { RoleBadge } from '@/components/ui/Badges';
import { cn } from '@/lib/cn';

export function DemoCredentialsModal({
  open,
  onClose,
  accounts = [],
  selectedRole = '',
  loadingRole = '',
  onSelectAccount,
}) {
  useEffect(() => {
    if (!open) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] text-[#141414] shadow-2xl animate-[dropdownIn_160ms_ease-out] dark:border-[#303030] dark:bg-[#191919] dark:text-[#F5F5F5]">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E5E5E5] px-6 py-4 dark:border-[#303030]">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] text-[#525252] dark:border-[#303030] dark:bg-[#242424] dark:text-[#A3A3A3]">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="demo-modal-title"
                className="text-base font-semibold text-[#141414] dark:text-[#F5F5F5]"
              >
                Demo Credentials
              </h2>
              <p className="mt-0.5 text-xs text-[#737373] dark:text-[#A3A3A3]">
                Select an account below to sign in directly to MarketPulse.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(loadingRole)}
            aria-label="Close demo credentials modal"
            className="cursor-pointer rounded-lg p-1.5 text-[#737373] transition-colors hover:bg-[#F5F5F5] hover:text-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#525252] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#A3A3A3] dark:hover:bg-[#242424] dark:hover:text-[#F5F5F5] dark:focus-visible:ring-[#A3A3A3]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Account Cards */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {accounts.map((acc) => {
            const isSelected = selectedRole === acc.role;
            const isRoleLoading = loadingRole === acc.role;
            const anyLoading = Boolean(loadingRole);
            return (
              <button
                key={acc.role}
                type="button"
                disabled={anyLoading}
                onClick={() => onSelectAccount(acc)}
                className={cn(
                  'group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60',
                  'border-[#E5E5E5] bg-[#F5F5F5]/60 hover:border-[#525252]/60 hover:bg-[rgba(20,20,20,0.06)] hover:backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#525252]',
                  'dark:border-[#303030] dark:bg-[#242424]/70 dark:hover:border-[#A3A3A3]/60 dark:hover:bg-[rgba(255,255,255,0.08)] dark:focus-visible:ring-[#A3A3A3]',
                  isSelected &&
                    'border-[#141414] bg-[rgba(20,20,20,0.06)] ring-1 ring-[#141414]/25 dark:border-[#A3A3A3] dark:bg-[rgba(255,255,255,0.08)] dark:ring-[#A3A3A3]/30'
                )}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#141414] dark:text-[#F5F5F5]">
                      {acc.name}
                    </span>
                    <RoleBadge role={acc.role} />
                  </div>
                  <p className="truncate text-xs font-medium text-[#525252] dark:text-[#A3A3A3]">
                    {acc.email}
                  </p>
                  {acc.summary ? (
                    <p className="truncate text-[11px] text-[#737373] dark:text-[#A3A3A3]">
                      {acc.summary}
                    </p>
                  ) : null}
                </div>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E5] bg-[#FFFFFF] text-[#525252] transition-all duration-150 group-hover:border-[#525252]/50 group-hover:text-[#141414] dark:border-[#303030] dark:bg-[#191919] dark:text-[#A3A3A3] dark:group-hover:border-[#A3A3A3]/50 dark:group-hover:text-[#F5F5F5]">
                  {isRoleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
