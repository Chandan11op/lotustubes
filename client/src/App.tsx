import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { LotusV3Experience } from './v3/LotusV3Experience';
import { IndustriesSection } from './components/Industries/IndustriesSection';
import { SiteNavbar } from './components/layout/SiteNavbar';
import { SiteFooter } from './components/layout/SiteFooter';
import { AboutPage } from './pages/AboutPage';
import { IndustriesPage } from './pages/IndustriesPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { NewsSocialPage } from './pages/NewsSocialPage';
import { ContactPage } from './pages/ContactPage';
import { NotFoundPage } from './pages/NotFoundPage';
import './styles/site.css';

gsap.registerPlugin(ScrollTrigger);

/**
 * Preserves the exact Home Page experience owned by Himanshu (Ansh.Dev)
 * without altering any section markup, timing, or styles.
 */
function HomeExperience() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const lenis = new Lenis({
      duration: 0.48,
      easing: (t: number) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
      touchMultiplier: 1.25,
    });
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, []);

  return (
    <>
      <LotusV3Experience />
      <IndustriesSection />
    </>
  );
}

function InnerShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="lt-page">
      <main className="lt-page-main">{children}</main>
      <SiteFooter />
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <SiteNavbar />
      <Routes>
        <Route path="/" element={<HomeExperience />} />
        <Route path="/about" element={<InnerShell><AboutPage /></InnerShell>} />
        <Route path="/industries" element={<InnerShell><IndustriesPage /></InnerShell>} />
        <Route path="/industries/:slug" element={<InnerShell><IndustriesPage /></InnerShell>} />
        <Route path="/products" element={<InnerShell><ProductsPage /></InnerShell>} />
        <Route path="/products/:slug" element={<InnerShell><ProductDetailPage /></InnerShell>} />
        <Route path="/news-social" element={<InnerShell><NewsSocialPage /></InnerShell>} />
        <Route path="/news" element={<InnerShell><NewsSocialPage /></InnerShell>} />
        <Route path="/contact" element={<InnerShell><ContactPage /></InnerShell>} />
        <Route path="*" element={<InnerShell><NotFoundPage /></InnerShell>} />
      </Routes>
    </BrowserRouter>
  );
}
