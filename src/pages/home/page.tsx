import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Workbench from './components/Workbench';
import Personas from './components/Personas';
import Agents from './components/Agents';
import Features from './components/Features';
import HowItWorks from './components/HowItWorks';
import Ecosystem from './components/Ecosystem';
import Gateway from './components/Gateway';
import Testimonials from './components/Testimonials';
import Download from './components/Download';
import Pricing from './components/Pricing';
import Faq from './components/Faq';
import Footer from './components/Footer';
import { useRevealAll } from '@/lib/reveal';

export default function Home() {
  useRevealAll();
  return (
    <div className="min-h-screen bg-void-900 text-fog-100">
      <Navbar />
      <main>
        <Hero />
        <Workbench />
        <Personas />
        <Agents />
        <Features />
        <HowItWorks />
        <Ecosystem />
        <Gateway />
        <Testimonials />
        <Download />
        <Pricing />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
