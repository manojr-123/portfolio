import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Github,
  Linkedin,
  RefreshCw,
  Plus,
  Check,
  ArrowRight,
  ExternalLink,
  AlertCircle,
  Link2,
  Upload,
  FileText,
  X,
} from 'lucide-react';
import type { CertificationItem, ProjectCategory, ProjectItem } from '../data/portfolioData';

interface GitHubRepo {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  updated_at: string;
  topics?: string[];
}

export interface ProfileLinks {
  githubUsername: string;
  linkedinUrl: string;
  autoSyncEnabled: boolean;
}

interface SyncHubProps {
  profileLinks: ProfileLinks;
  onSaveLinks: (links: ProfileLinks) => void;
  onImportProject: (project: ProjectItem) => void;
  importedRepoIds: string[];
  onAddCertification: (cert: CertificationItem) => void;
}

const SOC_KEYWORDS = [
  'soc', 'siem', 'splunk', 'wazuh', 'elastic', 'wireshark', 'pcap',
  'security', 'cyber', 'malware', 'phishing', 'threat', 'incident',
  'ids', 'suricata', 'sigma', 'nmap', 'blue', 'sysmon', 'osint',
];

const MAX_CERT_BYTES = 3 * 1024 * 1024; // Keep localStorage safe (~3MB max file)

function inferCategory(repo: GitHubRepo): Exclude<ProjectCategory, 'All'> {
  const text = `${repo.name} ${repo.description ?? ''} ${(repo.topics ?? []).join(' ')}`.toLowerCase();
  if (text.includes('pcap') || text.includes('wireshark') || text.includes('network') || text.includes('nmap')) {
    return 'Network Analysis';
  }
  if (text.includes('qr') || text.includes('web') || text.includes('url') || text.includes('app')) {
    return 'App Security';
  }
  if (text.includes('playbook') || text.includes('incident') || text.includes('phish') || text.includes('triage')) {
    return 'Incident Response';
  }
  return 'SIEM & Detection';
}

function isSecurityRepo(repo: GitHubRepo) {
  const text = `${repo.name} ${repo.description ?? ''} ${(repo.topics ?? []).join(' ')}`.toLowerCase();
  return SOC_KEYWORDS.some((kw) => text.includes(kw));
}

function normalizeLinkedinUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function SyncHub({
  profileLinks,
  onSaveLinks,
  onImportProject,
  importedRepoIds,
  onAddCertification,
}: SyncHubProps) {
  const [savedGhInput, setSavedGhInput] = useState(profileLinks.githubUsername);
  const [savedLiInput, setSavedLiInput] = useState(profileLinks.linkedinUrl);
  const [autoSyncDraft, setAutoSyncDraft] = useState(profileLinks.autoSyncEnabled);
  const [linksSavedMsg, setLinksSavedMsg] = useState<string | null>(null);
  const [linksError, setLinksError] = useState<string | null>(null);

  const [ghUsername, setGhUsername] = useState(profileLinks.githubUsername);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);
  const [ghRepos, setGhRepos] = useState<GitHubRepo[]>([]);
  const [ghFetchedFor, setGhFetchedFor] = useState<string | null>(null);

  // Simplified certificate upload: Title + File upload only
  const [certTitle, setCertTitle] = useState('');
  const [certFileName, setCertFileName] = useState<string | null>(null);
  const [certFileDataUrl, setCertFileDataUrl] = useState<string | null>(null);
  const [certFileType, setCertFileType] = useState<'pdf' | 'image' | undefined>(undefined);
  const [certAddedMsg, setCertAddedMsg] = useState<string | null>(null);
  const [certError, setCertError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const importedRef = useRef(importedRepoIds);
  importedRef.current = importedRepoIds;

  const autoFetchedUserRef = useRef<string | null>(null);

  const buildProjectFromRepo = useCallback((repo: GitHubRepo, owner: string): ProjectItem => {
    const updatedDate = new Date(repo.updated_at).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });

    return {
      id: `gh-${repo.id}`,
      title: repo.name.replace(/[-_]/g, ' '),
      category: inferCategory(repo),
      date: `Updated ${updatedDate}`,
      summary: repo.description || 'Public repository synced live from GitHub.',
      description:
        repo.description ||
        `Live repository synced from github.com/${owner}. Add a structured README describing your lab setup and outcomes.`,
      environment: `GitHub Repository · ${repo.language ?? 'Documentation'}`,
      source: 'GitHub Sync',
      repoUrl: repo.html_url,
      tools: [repo.language || 'Git', ...(repo.topics?.slice(0, 3) ?? ['SOC Lab'])],
      steps: [
        'Repository fetched live from the public GitHub REST API.',
        'Automatically placed into the Projects showcase.',
      ],
      findings: [`Stars: ${repo.stargazers_count}`],
      snippetLabel: 'Clone Repository',
      snippet: `git clone ${repo.html_url}.git`,
    };
  }, []);

  const fetchGitHubRepos = useCallback(
    async (rawUsername: string, autoImportSecurity: boolean) => {
      const cleaned = rawUsername.trim().replace(/^@/, '');
      if (!cleaned) {
        setGhError('Enter a GitHub username to fetch repositories.');
        return;
      }

      setGhLoading(true);
      setGhError(null);
      setGhRepos([]);

      try {
        const res = await fetch(
          `https://api.github.com/users/${encodeURIComponent(cleaned)}/repos?sort=updated&per_page=8`,
          { headers: { Accept: 'application/vnd.github+json' } }
        );
        if (res.status === 404) {
          setGhError(`GitHub user "${cleaned}" was not found.`);
          return;
        }
        if (res.status === 403) {
          setGhError('GitHub API rate limit reached. Try again shortly.');
          return;
        }
        if (!res.ok) {
          setGhError('Could not load repositories from GitHub right now.');
          return;
        }

        const repos = (await res.json()) as GitHubRepo[];
        setGhRepos(repos);
        setGhFetchedFor(cleaned);

        if (autoImportSecurity) {
          repos
            .filter((r) => isSecurityRepo(r) && !importedRef.current.includes(`gh-${r.id}`))
            .forEach((r) => onImportProject(buildProjectFromRepo(r, cleaned)));
        }
      } catch {
        setGhError('Network error while contacting the GitHub API.');
      } finally {
        setGhLoading(false);
      }
    },
    [buildProjectFromRepo, onImportProject]
  );

  // Auto-fetch repos once on load whenever a GitHub username is already saved.
  useEffect(() => {
    const saved = profileLinks.githubUsername.trim();
    if (!saved || autoFetchedUserRef.current === saved) return;
    autoFetchedUserRef.current = saved;
    setGhUsername(saved);
    void fetchGitHubRepos(saved, profileLinks.autoSyncEnabled);
  }, [profileLinks.githubUsername, profileLinks.autoSyncEnabled, fetchGitHubRepos]);

  const handleSaveAccounts = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedGh = savedGhInput.trim().replace(/^@/, '');
    const normalizedLi = normalizeLinkedinUrl(savedLiInput);

    if (normalizedLi) {
      try {
        const parsed = new URL(normalizedLi);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setLinksError('Enter a valid LinkedIn URL starting with https://');
          return;
        }
      } catch {
        setLinksError('Enter a valid LinkedIn URL (e.g. https://linkedin.com/in/your-name).');
        return;
      }
    }

    setLinksError(null);
    onSaveLinks({
      githubUsername: cleanedGh,
      linkedinUrl: normalizedLi,
      autoSyncEnabled: autoSyncDraft,
    });
    setGhUsername(cleanedGh);
    setLinksSavedMsg(
      cleanedGh
        ? `Saved! Connected to github.com/${cleanedGh}${normalizedLi ? ' & LinkedIn' : ''}.`
        : 'Profile links updated.'
    );
    window.setTimeout(() => setLinksSavedMsg(null), 4000);

    if (cleanedGh) {
      autoFetchedUserRef.current = cleanedGh;
      void fetchGitHubRepos(cleanedGh, autoSyncDraft);
    }
  };

  const handleFetchGitHub = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchGitHubRepos(ghUsername, false);
  };

  const handleImportRepo = (repo: GitHubRepo) => {
    onImportProject(buildProjectFromRepo(repo, ghFetchedFor || ghUsername));
  };

  const handleCertFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');
    if (!isPdf && !isImage) {
      setCertError('Please upload a PDF or image file (PNG, JPG, WebP).');
      return;
    }

    if (file.size > MAX_CERT_BYTES) {
      setCertError('File is larger than 3 MB. Please compress it or share it in chat so I can embed it permanently.');
      return;
    }

    setCertError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setCertFileDataUrl(reader.result as string);
      setCertFileName(file.name);
      setCertFileType(isPdf ? 'pdf' : 'image');
    };
    reader.onerror = () => {
      setCertError('Could not read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const clearSelectedFile = () => {
    setCertFileName(null);
    setCertFileDataUrl(null);
    setCertFileType(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim()) {
      setCertError('Enter the certificate title.');
      return;
    }
    if (!certFileDataUrl) {
      setCertError('Please upload your certificate file (PDF or image).');
      return;
    }
    setCertError(null);

    const newCert: CertificationItem = {
      id: `li-${Date.now()}`,
      title: certTitle.trim(),
      issuer: 'Uploaded Certificate',
      date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      status: 'Completed',
      credentialId: 'Uploaded',
      pdfUrl: certFileDataUrl,
      fileType: certFileType,
      source: 'LinkedIn Sync',
    };

    onAddCertification(newCert);
    setCertTitle('');
    clearSelectedFile();
    setCertAddedMsg(`Added "${newCert.title}" to your Certificates slides.`);
    window.setTimeout(() => setCertAddedMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Connected Accounts Card */}
      <form
        onSubmit={handleSaveAccounts}
        className="glass-surface rounded-3xl p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Link2 className="accent-text h-5 w-5" />
              <h3 className="font-display text-lg font-semibold text-white">Connected Accounts</h3>
            </div>
            <p className="mt-1.5 text-sm text-slate-400">
              Save your GitHub username and LinkedIn URL once to wire up your social links and auto-fetch repos on every load.
            </p>
          </div>
          {profileLinks.githubUsername && (
            <span className="accent-soft-bg accent-text rounded-full px-3 py-1 font-mono text-[11px]">
              @{profileLinks.githubUsername}
            </span>
          )}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="saved-gh" className="mb-1 block text-xs text-slate-300">
              GitHub Username
            </label>
            <input
              id="saved-gh"
              type="text"
              value={savedGhInput}
              onChange={(e) => setSavedGhInput(e.target.value)}
              placeholder="e.g. manojr-soc"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="saved-li" className="mb-1 block text-xs text-slate-300">
              LinkedIn Profile URL
            </label>
            <input
              id="saved-li"
              type="text"
              value={savedLiInput}
              onChange={(e) => setSavedLiInput(e.target.value)}
              placeholder="https://linkedin.com/in/your-profile"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={autoSyncDraft}
              onChange={(e) => setAutoSyncDraft(e.target.checked)}
              className="h-4 w-4 rounded border-white/25 bg-black/50 accent-blue-500"
            />
            <span>Auto-import matching cybersecurity repos when page loads</span>
          </label>

          <button
            type="submit"
            className="accent-bg inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Save &amp; Connect</span>
          </button>
        </div>

        {linksError && <p className="mt-3 text-xs text-amber-300">{linksError}</p>}
        {linksSavedMsg && (
          <p className="accent-text mt-3 flex items-center gap-1.5 text-xs">
            <Check className="h-3.5 w-3.5" />
            <span>{linksSavedMsg}</span>
          </p>
        )}
      </form>

      {/* Honest Workflow Explanation */}
      <div className="glass-surface grid gap-6 rounded-3xl p-6 sm:p-8 md:grid-cols-2">
        <div>
          <p className="accent-text font-mono text-xs">GitHub Auto-Sync · Native API</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-200">
            <span>Push SOC Repo</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
            <span>GitHub REST API</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
            <span>Projects Update Live</span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
            Once your GitHub username is saved above, public repositories are fetched automatically on load — and matching SOC repos can auto-appear in Projects.
          </p>
        </div>
        <div className="border-t border-white/10 pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <p className="font-mono text-xs text-amber-300">Direct Certificate Upload · Note</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-200">
            <span>Enter Title</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
            <span>Upload PDF / Image</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
            <span>Slides Update Live</span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
            LinkedIn blocks automated scraping of personal certificates, so you can upload any certificate right below and save it instantly in your browser.
          </p>
        </div>
      </div>

      {/* Sync Tools */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-surface flex flex-col rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Github className="h-5 w-5 text-white" />
            <h3 className="font-display text-lg font-semibold text-white">Live GitHub Repository Sync</h3>
          </div>
          <p className="mt-1.5 text-sm text-slate-400">
            Fetch any public GitHub profile to import projects straight into your portfolio.
          </p>

          <form onSubmit={handleFetchGitHub} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={ghUsername}
              onChange={(e) => setGhUsername(e.target.value)}
              placeholder="GitHub username"
              className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
            />
            <button
              type="submit"
              disabled={ghLoading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#04060A] transition-colors hover:bg-slate-200 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${ghLoading ? 'animate-spin' : ''}`} />
              <span>{ghLoading ? 'Fetching...' : 'Fetch Repos'}</span>
            </button>
          </form>

          {ghError && (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>{ghError}</span>
            </div>
          )}

          <div className="mt-5 flex-1">
            {!ghLoading && ghRepos.length === 0 && !ghError && (
              <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-slate-500">
                Save your GitHub username above or enter one here to pull live repositories.
              </div>
            )}

            {ghRepos.length > 0 && (
              <div className="divide-y divide-white/10 border-t border-white/10">
                {ghRepos.map((repo) => {
                  const alreadyAdded = importedRepoIds.includes(`gh-${repo.id}`);
                  const match = isSecurityRepo(repo);
                  return (
                    <div key={repo.id} className="flex items-start justify-between gap-3 py-3.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <a
                            href={repo.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 truncate text-sm font-medium text-white hover:opacity-80"
                          >
                            <span className="truncate">{repo.name}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 text-slate-500" />
                          </a>
                          {match && <span className="accent-text font-mono text-[11px]">Security Match</span>}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                          {repo.description || 'No description'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => handleImportRepo(repo)}
                        className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                          alreadyAdded
                            ? 'border border-white/10 text-slate-400'
                            : 'border border-white/20 bg-white/[0.06] text-white hover:bg-white hover:text-[#04060A]'
                        }`}
                      >
                        {alreadyAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Simplified Upload Certificate Slide Card */}
        <div id="upload-certificate" className="glass-surface flex flex-col justify-between rounded-3xl p-6 sm:p-8">
          <div>
            <div className="flex items-center gap-2.5">
              <Linkedin className="h-5 w-5 text-white" />
              <h3 className="font-display text-lg font-semibold text-white">Add Certificate Slide</h3>
            </div>
            <p className="mt-1.5 text-sm text-slate-400">
              Enter the certificate title and upload your PDF or image directly.
            </p>

            <form onSubmit={handleCertSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs text-slate-300" htmlFor="cert-title">
                  Certificate Title
                </label>
                <input
                  id="cert-title"
                  type="text"
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                  placeholder="e.g. Microsoft SC-200 or Splunk Core User"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs text-slate-300">
                  Upload Certificate (PDF or Image)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={handleCertFileChange}
                  className="hidden"
                />

                {!certFileName ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-black/30 px-4 py-10 text-center transition-colors hover:border-white/45 hover:bg-white/[0.04]"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05]">
                      <Upload className="accent-text h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-white">Click to upload certificate</p>
                    <p className="mt-1 text-xs text-slate-500">PDF, PNG, or JPG (up to 3 MB)</p>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText className="accent-text h-5 w-5 shrink-0" />
                      <span className="truncate text-sm text-white">{certFileName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                      aria-label="Remove selected certificate file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {certError && <p className="text-xs text-amber-300">{certError}</p>}
              {certAddedMsg && (
                <p className="accent-text flex items-center gap-1.5 text-xs">
                  <Check className="h-3.5 w-3.5" />
                  <span>{certAddedMsg}</span>
                </p>
              )}

              <button
                type="submit"
                className="accent-bg inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-semibold transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Certificate Slide</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
