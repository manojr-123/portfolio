import type { ProjectCategory, ProjectItem } from '../data/portfolioData';

interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  archived: boolean;
  pushed_at: string;
}

const CACHE_KEY_PREFIX = 'manoj_gh_repos_v1_';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes to stay well under GitHub rate limits

function formatRepoTitle(name: string): string {
  return name
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bSoc\b/g, 'SOC')
    .replace(/\bSiem\b/g, 'SIEM')
    .replace(/\bSpl\b/g, 'SPL')
    .replace(/\bIds\b/g, 'IDS')
    .replace(/\bIps\b/g, 'IPS')
    .replace(/\bApi\b/g, 'API')
    .replace(/\bSql\b/g, 'SQL')
    .replace(/\bIoc\b/g, 'IOC')
    .replace(/\bDfir\b/g, 'DFIR')
    .replace(/\bDns\b/g, 'DNS')
    .replace(/\bHttp\b/g, 'HTTP')
    .replace(/\bTcp\b/g, 'TCP');
}

function classifyRepo(repo: GitHubRepo): Exclude<ProjectCategory, 'All'> {
  const text = `${repo.name} ${repo.description ?? ''} ${(repo.topics ?? []).join(' ')} ${repo.language ?? ''}`.toLowerCase();
  if (/wireshark|pcap|packet|network|dns|tcp|udp|nmap|traffic|snort|suricata|zeek/.test(text)) {
    return 'Network Analysis';
  }
  if (/incident|forensic|dfir|malware|response|ransomware|playbook|triage/.test(text)) {
    return 'Incident Response';
  }
  if (/owasp|xss|sql|burp|pentest|web|vuln|app|auth|csrf|injection/.test(text)) {
    return 'App Security';
  }
  return 'SIEM & Detection';
}

function formatMonthYear(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(new Date(iso));
  } catch {
    return 'GitHub';
  }
}

export function mapRepoToProject(repo: GitHubRepo): ProjectItem {
  const category = classifyRepo(repo);
  const title = formatRepoTitle(repo.name);
  const description =
    repo.description?.trim() ||
    `Public cybersecurity repository maintained on GitHub (${repo.full_name}).`;
  const tools = Array.from(
    new Set([
      ...(repo.language ? [repo.language] : []),
      ...(repo.topics ?? []).slice(0, 4).map((t) => formatRepoTitle(t)),
      'GitHub',
    ])
  );

  return {
    id: `gh-${repo.id}`,
    title,
    category,
    date: formatMonthYear(repo.pushed_at),
    summary: description,
    description,
    environment: `Live GitHub Repository · ${repo.full_name}`,
    source: 'GitHub Sync',
    repoUrl: repo.html_url,
    tools,
    steps: [
      `Automatically synced from GitHub repository ${repo.full_name}.`,
      `Latest repository activity recorded on ${formatMonthYear(repo.pushed_at)}.`,
      ...(repo.homepage ? [`Live deployment available at ${repo.homepage}.`] : []),
    ],
    findings: [
      `Public repository with ${repo.stargazers_count} star${repo.stargazers_count === 1 ? '' : 's'} and ${repo.forks_count} fork${repo.forks_count === 1 ? '' : 's'}.`,
      `Categorized under ${category} based on repository topics and description.`,
    ],
    snippetLabel: 'Clone Repository',
    snippet: `git clone ${repo.html_url}.git`,
  };
}

/**
 * Silently fetches public repositories for the configured GitHub username
 * so new projects pushed to GitHub appear automatically in the read-only portfolio.
 * Returns [] gracefully when unconfigured, offline, or rate-limited.
 */
export async function fetchGitHubProjects(
  username: string,
  excludeRepos: string[] = [],
  limit = 8
): Promise<ProjectItem[]> {
  const cleanUser = username.trim().replace(/^@/, '');
  if (!cleanUser) return [];

  const cacheKey = `${CACHE_KEY_PREFIX}${cleanUser.toLowerCase()}`;
  try {
    const cachedRaw = sessionStorage.getItem(cacheKey);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw) as { timestamp: number; items: ProjectItem[] };
      if (Date.now() - cached.timestamp < CACHE_TTL_MS && Array.isArray(cached.items)) {
        return cached.items.slice(0, limit);
      }
    }
  } catch {
    // Ignore storage access issues
  }

  try {
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?sort=pushed&per_page=24&type=owner`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
        },
      }
    );
    if (!response.ok) return [];

    const data = (await response.json()) as unknown;
    if (!Array.isArray(data)) return [];

    const excluded = new Set([
      cleanUser.toLowerCase(),
      ...excludeRepos.map((r) => r.trim().toLowerCase()),
    ]);

    const items = (data as GitHubRepo[])
      .filter((r) => !r.fork && !r.archived && !excluded.has(r.name.toLowerCase()))
      .slice(0, limit)
      .map(mapRepoToProject);

    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), items }));
    } catch {
      // Ignore storage quota
    }

    return items;
  } catch {
    return [];
  }
}
