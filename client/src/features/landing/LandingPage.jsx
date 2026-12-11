import { useEffect } from 'react';
import Lenis from 'lenis';
import { ensureGsapRegistered, gsap, ScrollTrigger, prefersReducedMotion } from './motion/gsapConfig';
import { Preloader } from './motion/Preloader';
import { ScrollProgress } from './motion/ScrollProgress';
import { CustomCursor } from './motion/CustomCursor';
import { LandingNavbar } from './components/LandingNavbar';
import { HeroSection } from './components/HeroSection';
import { KineticMarquee } from './components/KineticMarquee';
import { ValuePropSection } from './components/ValuePropSection';
import { ProductIntroSection } from './components/ProductIntroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { FeaturesSection } from './components/FeaturesSection';
import { ProductShowcaseSection } from './components/ProductShowcaseSection';
import { BenefitsSection } from './components/BenefitsSection';
import { CTASection } from './components/CTASection';
import { LandingFooter } from './components/LandingFooter';

ensureGsapRegistered();

const DEMO_SITE_URL = import.meta.env.VITE_DEMO_SITE_URL || 'http://localhost:5174';

/**
 * Public MarketPulse editorial landing page.
 * Owns Lenis smooth scroll and GSAP ScrollTrigger while mounted, intercepts
 * internal `#anchor` links cleanly through Lenis, and disposes everything on unmount.
 */
export function LandingPage() {
  useEffect(() => {
    const reduced = prefersReducedMotion();
    let lenis = null;
    let tickHandler = null;

    if (!reduced) {
      try {
        lenis = new Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.5,
        });

        lenis.on('scroll', ScrollTrigger.update);

        tickHandler = (time) => {
          lenis.raf(time * 1000);
        };

        gsap.ticker.add(tickHandler);
        gsap.ticker.lagSmoothing(0);
      } catch {
        // Fallback to native smooth scrolling if Lenis cannot initialize
      }
    }

    const handleHashClick = (e) => {
      const anchor = e.target?.closest?.('a[href^="#"]');
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.querySelector(hash);
      if (!target) return;

      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(target, { offset: -64 });
      } else {
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    };

    document.addEventListener('click', handleHashClick);
    const refreshId = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);

    return () => {
      window.clearTimeout(refreshId);
      document.removeEventListener('click', handleHashClick);
      if (tickHandler) {
        gsap.ticker.remove(tickHandler);
      }
      if (lenis) {
        lenis.destroy();
      }
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return (
    <div className="min-h-screen bg-app-bg text-ink selection:bg-primary selection:text-primary-contrast">
      <Preloader />
      <ScrollProgress />
      <CustomCursor />

      <LandingNavbar demoUrl={DEMO_SITE_URL} />

      <main>
        <HeroSection />
        <KineticMarquee />
        <ValuePropSection />
        <ProductIntroSection />
        <HowItWorksSection />
        <FeaturesSection />
        <ProductShowcaseSection />
        <BenefitsSection demoUrl={DEMO_SITE_URL} />
        <CTASection />
      </main>

      <LandingFooter demoUrl={DEMO_SITE_URL} />
    </div>
  );
}
