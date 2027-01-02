import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Download, Menu, X } from 'lucide-react';
import { DEMO_IMAGES, PROFILE } from '../data/portfolioData';

export const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'soc-lab', label: 'SOC Lab' },
  { id: 'certifications', label: 'Certificates' },
  { id: 'journey', label: 'Journey' },
];

interface FloatingNavProps {
  activeSection: string;
}

export default function FloatingNav({ activeSection }: FloatingNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const contactActive = activeSection === 'contact';

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {/* Subtle emerald-to-gold scroll progress bar along the top edge */}
      <motion.div
        style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
        className="h-[2px] w-full bg-gradient-to-r from-emerald-500 via-emerald-300 to-amber-400"
        aria-hidden="true"
      />

      <div className="px-3 pt-2.5 sm:px-4 sm:pt-3.5">
        <div
          className={`mx-auto flex h-12 max-w-5xl items-center justify-between gap-3 rounded-full border px-4 backdrop-blur-xl transition-all duration-300 sm:h-13 sm:gap-4 sm:px-5 ${
            scrolled
              ? 'border-emerald-400/20 bg-[#040908]/92 shadow-[0_18px_46px_-18px_rgba(0,0,0,0.95)]'
              : 'border-white/10 bg-[#050a09]/80 shadow-[0_14px_34px_-20px_rgba(0,0,0,0.8)]'
          }`}
        >
          <a
            href="#home"
            className="flex items-center gap-2 font-display text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
          >
            <span className="h-2 w-2 rounded-full bg-gradient-to-tr from-emerald-400 to-amber-300" aria-hidden="true" />
            <span>{PROFILE.brand}</span>
          </a>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`relative rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-full border border-emerald-400/25 bg-emerald-400/12"
                    />
                  )}
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={DEMO_IMAGES.resumePdf}
              download="Manoj_R_Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#02120d] transition-colors hover:bg-emerald-200 whitespace-nowrap sm:inline-flex"
            >
              <span>Resume PDF</span>
              <Download className="h-3 w-3" />
            </a>
            <a
              href="#contact"
              className={`hidden rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap lg:inline-flex ${
                contactActive
                  ? 'border-emerald-400/45 bg-emerald-400/15 text-emerald-200'
                  : 'border-white/15 text-white hover:border-emerald-400/40'
              }`}
            >
              Contact
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-slate-100 transition-colors hover:border-emerald-400/40 lg:hidden"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 -z-10 bg-black/50 lg:hidden"
                onClick={() => setMobileOpen(false)}
                aria-hidden="true"
              />
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="mx-auto mt-2 max-w-5xl rounded-2xl border border-emerald-400/15 bg-[#040908]/95 p-4 shadow-2xl backdrop-blur-xl lg:hidden"
              >
                <nav className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {NAV_ITEMS.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        activeSection === item.id
                          ? 'border border-emerald-400/20 bg-emerald-400/12 text-white'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </a>
                  ))}
                  <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 sm:col-span-2">
                    <a
                      href={DEMO_IMAGES.resumePdf}
                      download="Manoj_R_Resume.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs font-semibold text-[#02120d]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Resume PDF</span>
                    </a>
                    <a
                      href="#contact"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center rounded-xl border border-white/15 px-3 py-2.5 text-xs font-medium text-white"
                    >
                      Contact
                    </a>
                  </div>
                </nav>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
