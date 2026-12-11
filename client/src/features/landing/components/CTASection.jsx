import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { TextReveal } from '../motion/TextReveal';
import { MagneticButton } from '../motion/MagneticButton';

export function CTASection() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="border-b border-border bg-app-bg py-28 sm:py-36">
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
          [07 / Ready to Prioritize]
        </p>

        <TextReveal
          as="h2"
          mode="words"
          className="mx-auto mt-6 max-w-4xl text-4xl font-bold tracking-[-0.03em] text-navy sm:text-5xl lg:text-[3.75rem] lg:leading-[1.06]"
        >
          STOP GUESSING. START UNDERSTANDING YOUR BUYERS.
        </TextReveal>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-secondary sm:text-lg">
          Bring your target companies, engagement signals, campaigns, and sales
          follow-ups together inside MarketPulse.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <MagneticButton
            to={isAuthenticated ? '/dashboard' : '/register'}
            variant="primary"
            size="lg"
          >
            {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
            <ArrowRight className="h-4 w-4" />
          </MagneticButton>

          {!isAuthenticated && (
            <MagneticButton to="/login" variant="secondary" size="lg">
              Sign In to Existing Account
            </MagneticButton>
          )}
        </div>
      </div>
    </section>
  );
}
