import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../data/portfolioData';

interface AddProjectModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (project: ProjectItem) => void;
}

const PROJECT_CATEGORIES: Exclude<ProjectCategory, 'All'>[] = [
  'SIEM & Detection',
  'Network Analysis',
  'Incident Response',
  'App Security',
];

function sanitizeUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export default function AddProjectModal({ open, onClose, onAdd }: AddProjectModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Exclude<ProjectCategory, 'All'>>('SIEM & Detection');
  const [date, setDate] = useState('2026');
  const [summary, setSummary] = useState('');
  const [toolsInput, setToolsInput] = useState('Splunk, Sysmon');
  const [stepsInput, setStepsInput] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [snippet, setSnippet] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) {
      setError('Enter both a project title and a short summary.');
      return;
    }

    const safeRepo = sanitizeUrl(repoUrl);
    if (repoUrl.trim() && !safeRepo) {
      setError('Enter a valid GitHub or project URL (https://...).');
      return;
    }

    const tools = toolsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const steps = stepsInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const newProject: ProjectItem = {
      id: `added-${Date.now()}`,
      title: title.trim(),
      category,
      date: date.trim() || '2026',
      summary: summary.trim(),
      description: summary.trim(),
      environment: tools.length > 0 ? tools.join(' · ') : category,
      source: 'Added',
      repoUrl: safeRepo,
      tools: tools.length > 0 ? tools : [category],
      steps: steps.length > 0 ? steps : ['Added directly to portfolio case studies.'],
      findings: ['Documented project outcomes and investigation notes.'],
      snippetLabel: snippet.trim() ? 'Query / Command Reference' : 'Environment',
      snippet: snippet.trim() || (safeRepo ? `git clone ${safeRepo}.git` : `${category} Lab`),
    };

    onAdd(newProject);
    setTitle('');
    setSummary('');
    setStepsInput('');
    setRepoUrl('');
    setSnippet('');
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-project-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-surface max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="accent-text font-mono text-xs">Portfolio Builder</p>
                <h3 id="add-project-title" className="mt-1 font-display text-2xl font-semibold text-white">
                  Add a New Project
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 transition-colors hover:bg-white hover:text-[#04060A]"
                aria-label="Close add project modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="proj-title" className="mb-1 block text-xs text-slate-300">
                  Project Title
                </label>
                <input
                  id="proj-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Phishing Email Investigation Lab"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="proj-category" className="mb-1 block text-xs text-slate-300">
                    Category
                  </label>
                  <select
                    id="proj-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Exclude<ProjectCategory, 'All'>)}
                    className="w-full rounded-xl border border-white/15 bg-[#080C14] px-3.5 py-2.5 text-sm text-white focus:border-white/40 focus:outline-none"
                  >
                    {PROJECT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="proj-date" className="mb-1 block text-xs text-slate-300">
                    Date / Label
                  </label>
                  <input
                    id="proj-date"
                    type="text"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    placeholder="2026"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="proj-summary" className="mb-1 block text-xs text-slate-300">
                  Summary
                </label>
                <textarea
                  id="proj-summary"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe what you built, monitored, or investigated..."
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="proj-tools" className="mb-1 block text-xs text-slate-300">
                    Tools (comma-separated)
                  </label>
                  <input
                    id="proj-tools"
                    type="text"
                    value={toolsInput}
                    onChange={(e) => setToolsInput(e.target.value)}
                    placeholder="Splunk, Wireshark, VirusTotal"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="proj-repo" className="mb-1 block text-xs text-slate-300">
                    GitHub URL (Optional)
                  </label>
                  <input
                    id="proj-repo"
                    type="text"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/username/repo"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="proj-steps" className="mb-1 block text-xs text-slate-300">
                  Key Steps / Highlights (one per line, optional)
                </label>
                <textarea
                  id="proj-steps"
                  rows={3}
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  placeholder="Collected logs using Sysmon&#10;Wrote SPL query to detect brute-force attempts"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="proj-snippet" className="mb-1 block text-xs text-slate-300">
                  SPL Query or Command Snippet (Optional)
                </label>
                <textarea
                  id="proj-snippet"
                  rows={2}
                  value={snippet}
                  onChange={(e) => setSnippet(e.target.value)}
                  placeholder="index=windows EventCode=4625 | stats count by Account_Name"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                />
              </div>

              {error && <p className="text-xs text-amber-300">{error}</p>}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-slate-300 hover:border-white/35 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="accent-bg inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Save Project</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
