import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, ExternalLink } from 'lucide-react';
import type { ProjectItem } from '../data/portfolioData';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export default function ProjectModal({ project, onClose }: ProjectModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [project, onClose]);

  const handleCopy = async () => {
    if (!project) return;
    try {
      await navigator.clipboard.writeText(project.snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard ignored silently
    }
  };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0A0E16] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div className="min-w-0">
                <p className="font-mono text-xs text-slate-400">
                  {project.category} <span aria-hidden="true">·</span> {project.date}
                </p>
                <h3
                  id="project-modal-title"
                  className="mt-1 font-display text-xl font-semibold text-white sm:text-2xl"
                >
                  {project.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-slate-300 transition-colors hover:bg-white hover:text-[#04060A]"
                aria-label="Close project details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-6">
              {project.image && (
                <div className="mb-6 overflow-hidden rounded-2xl border border-white/10 bg-[#04060A]">
                  <img
                    src={project.image}
                    alt={project.title}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/9] w-full object-cover"
                  />
                </div>
              )}

              <p className="text-sm leading-relaxed text-slate-300">{project.description}</p>
              <p className="mt-3 font-mono text-xs text-[#7DD3FC]">{project.environment}</p>

              <div className="mt-6 grid gap-6 border-t border-white/10 pt-6 sm:grid-cols-2">
                <div>
                  <h4 className="font-display text-sm font-semibold text-white">Investigation Steps</h4>
                  <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-400">
                    {project.steps.map((step, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="font-mono text-xs text-[#38BDF8] tabular-nums">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <h4 className="font-display text-sm font-semibold text-white">Outcomes &amp; Tools</h4>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-400">
                    {project.findings.map((finding, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-white/60" aria-hidden="true" />
                        <span>{finding}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-xs text-slate-400">
                    Tools: <span className="text-slate-100">{project.tools.join(' · ')}</span>
                  </p>
                </div>
              </div>

              <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#04060A]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                  <span className="font-mono text-xs text-slate-400">{project.snippetLabel}</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-white"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#38BDF8]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-300">
                  <code>{project.snippet}</code>
                </pre>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-white/10 px-6 py-4">
              <span className="text-xs text-slate-500">
                {project.isDemo ? 'Template preview · ready for your real repo' : 'Live GitHub repository'}
              </span>
              <div className="flex items-center gap-3">
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#04060A] hover:bg-slate-200 whitespace-nowrap"
                  >
                    <span>Open Repo</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-white hover:border-white/35 whitespace-nowrap"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
