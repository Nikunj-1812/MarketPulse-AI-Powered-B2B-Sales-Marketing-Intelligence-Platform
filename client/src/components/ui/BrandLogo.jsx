import logoSrc from '@/assets/marketpulse-logo.png';
import { cn } from '@/lib/cn';

const SIZES = {
  sm: 'h-8 w-8 rounded-lg p-1',
  md: 'h-10 w-10 rounded-xl p-1',
  lg: 'h-12 w-12 rounded-xl p-1.5',
};

export function BrandLogo({
  size = 'md',
  className = '',
  alt = 'MarketPulse logo',
}) {
  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden border border-border bg-white shadow-xs',
        SIZES[size] || SIZES.md,
        className
      )}
    >
      <img
        src={logoSrc}
        alt={alt}
        className="h-full w-full object-contain"
      />
    </div>
  );
}
