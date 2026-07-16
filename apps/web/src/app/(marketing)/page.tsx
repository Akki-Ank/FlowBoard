import { Hero } from "@/components/marketing/hero";
import { LogoMarquee } from "@/components/marketing/logo-marquee";
import { Stats } from "@/components/marketing/stats";
import { Features } from "@/components/marketing/features";
import { Testimonials } from "@/components/marketing/testimonials";
import { Pricing } from "@/components/marketing/pricing";
import { FAQ } from "@/components/marketing/faq";
import { CtaBanner } from "@/components/marketing/cta-banner";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <LogoMarquee />
      <Stats />
      <Features />
      <Testimonials />
      <Pricing />
      <FAQ />
      <CtaBanner />
    </>
  );
}
