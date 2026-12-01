import './landing-motion.css';
import './landing-story.css';
import './landing-debrief.css';
import Logo from '@/components/Logo';
import LandingNav from '@/components/landing/LandingNav';
import LandingPageControls from '@/components/landing/LandingPageControls';
import LandingFooter from '@/components/landing/LandingFooter';
import HeroSection from '@/components/landing/sections/HeroSection';
import PainSection from '@/components/landing/sections/PainSection';
import SolutionSection from '@/components/landing/sections/SolutionSection';
import ShowcaseSection from '@/components/landing/sections/ShowcaseSection';
import FeaturesSection from '@/components/landing/sections/FeaturesSection';
import PricingSection from '@/components/landing/sections/PricingSection';
import BottomSection from '@/components/landing/sections/BottomSection';

export const revalidate = 300;

export default function Home() {
  return (
    <main id="landing-top" tabIndex={-1} className="trader-landing min-h-screen">
      {/* Nav */}
      <LandingNav ctaLabel="Start free" pricingHref="#pricing" logo={<Logo size={32} rounded="rounded-lg" glow wordmarkClassName="font-display text-lg font-bold tracking-tight" />} />

      <HeroSection />
      <PainSection />
      <SolutionSection />
      <ShowcaseSection />
      <FeaturesSection />
      <PricingSection />
      <BottomSection />

      <LandingFooter showGuides />

      <LandingPageControls />
    </main>
  );
}
