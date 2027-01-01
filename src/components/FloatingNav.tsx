import { useState } from 'react';
import { motion } from 'framer-motion';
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
  { id: 'sync', label: 'Sync' },
];

interface FloatingNavProps {
  activeSection: string;
}

export default function FloatingNav({ activeSection }: FloatingNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-4 z-40 px-4">
      <div className="mx-auto flex h-13 max-w-5xl items-center justify-between gap-4 rounded-full border border-white/10 bg-[#070A10]/85 px-4 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:px-5">
        <a
          href="#home"
          className="font-display text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          {PROFILE.brand}
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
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
                    className="absolute inset-0 -z-10 rounded-full bg-white/10"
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
            className="hidden items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#04060A] transition-colors hover:bg-slate-200 whitespace-nowrap sm:inline-flex"
          >
            <span>Resume PDF</span>
            <Download className="h-3 w-3" />
          </a>
          <a
            href="#contact"
            className="hidden rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-white/35 whitespace-nowrap md:inline-flex"
          >
            Contact
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-slate-100 md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-5xl rounded-2xl border border-white/10 bg-[#070A10]/95 p-4 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  activeSection === item.id
                    ? 'bg-white/10 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
              <a
                href={DEMO_IMAGES.resumePdf}
                download="Manoj_R_Resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#04060A]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Resume PDF</span>
              </a>
              <a
                href="#contact"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center rounded-xl border border-white/15 px-3 py-2 text-xs font-medium text-white"
              >
                Contact
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
