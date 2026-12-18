import './styles/landing.css';
import { ClosingSection } from './components/ClosingSection';
import { FeaturesSection } from './components/FeaturesSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingNavbar } from './components/LandingNavbar';
import { ProblemSection } from './components/ProblemSection';
import { PurposeSection } from './components/PurposeSection';
import { SolutionSection } from './components/SolutionSection';

export default function LandingPage() {
  return (
    <div className="nyaris-landing-root flex flex-1 flex-col">
      <LandingNavbar />
      <div className="flex-1">
        <HeroSection />
        <ProblemSection />
        <SolutionSection />
        <HowItWorksSection />
        <FeaturesSection />
        <PurposeSection />
        <ClosingSection />
      </div>
      <LandingFooter />
    </div>
  );
}
