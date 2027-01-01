/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bug,
  Check,
  Code2,
  ExternalLink,
  FileText,
  Flame,
  Github,
  Globe,
  GraduationCap,
  Laptop,
  Layers,
  Linkedin,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Network,
  Phone,
  Plus,
  Radar,
  Rocket,
  Search,
  Server,
  Shield,
  ShieldAlert,
  Target,
  Terminal,
  Trash2,
  Trophy,
  Upload,
  Users,
  Wifi,
} from 'lucide-react';
import FloatingNav, { NAV_ITEMS } from './components/FloatingNav';
import EarthGlobe from './components/EarthGlobe';
import PhotoUploadSlot from './components/PhotoUploadSlot';
import CertificationCarousel from './components/CertificationCarousel';
import ProjectModal from './components/ProjectModal';
import AddProjectModal from './components/AddProjectModal';
import SyncHub, { type ProfileLinks } from './components/SyncHub';
import CyberBackground from './components/CyberBackground';
import {
  CAPABILITY_GROUPS,
  CORE_SKILL_BADGES,
  DEMO_IMAGES,
  INITIAL_CERTIFICATIONS,
  INITIAL_PROJECTS,
  JOURNEY_MILESTONES,
  NETWORK_ARCS,
  NETWORK_NODES,
  PROFILE,
  SOC_LAB_TOPICS,
  type CertificationItem,
  type ProjectCategory,
  type ProjectItem,
} from './data/portfolioData';

const STORAGE_KEYS = {
  syncedProjects: 'manoj_r_future_synced_projects_v3',
  addedCerts: 'manoj_r_future_added_certs_v3',
  profileLinks: 'manoj_r_profile_links_v1',
};

const CATEGORIES: ProjectCategory[] = [
  'All',
  'SIEM & Detection',
  'App Security',
  'Network Analysis',
  'Incident Response',
];

const REVEAL_PROPS = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.14 },
  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
};

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function renderSkillIcon(type: 'splunk' | 'siem' | 'python' | 'linux' | 'wireshark') {
  switch (type) {
    case 'splunk':
      return <span className="font-mono text-xl font-bold text-white">&gt;_</span>;
    case 'siem':
      return <Shield className="h-6 w-6 text-white" />;
    case 'python':
      return <Code2 className="h-6 w-6 text-white" />;
    case 'linux':
      return <Terminal className="h-6 w-6 text-white" />;
    case 'wireshark':
      return <Wifi className="h-6 w-6 text-white" />;
  }
}

function renderFactIcon(type: 'grad' | 'shield' | 'laptop' | 'trophy') {
  switch (type) {
    case 'grad':
      return <GraduationCap className="h-4 w-4 text-slate-300" />;
    case 'shield':
      return <Shield className="h-4 w-4 text-slate-300" />;
    case 'laptop':
      return <Laptop className="h-4 w-4 text-slate-300" />;
    case 'trophy':
      return <Trophy className="h-4 w-4 text-slate-300" />;
  }
}

function renderMilestoneIcon(type: 'rocket' | 'grad' | 'shield' | 'trophy') {
  switch (type) {
    case 'rocket':
      return <Rocket className="h-5 w-5" />;
    case 'grad':
      return <GraduationCap className="h-5 w-5" />;
    case 'shield':
      return <Shield className="h-5 w-5" />;
    case 'trophy':
      return <Trophy className="h-5 w-5" />;
  }
}

function renderCapabilityIcon(name: string) {
  const key = name.toLowerCase();
  if (key.includes('siem') || key.includes('splunk')) return <Terminal className="h-4 w-4" />;
  if (key.includes('triage')) return <Search className="h-4 w-4" />;
  if (key.includes('lifecycle')) return <Activity className="h-4 w-4" />;
  if (key.includes('severity')) return <ShieldAlert className="h-4 w-4" />;
  if (key.includes('mitre')) return <Target className="h-4 w-4" />;
  if (key.includes('owasp')) return <Bug className="h-4 w-4" />;
  if (key.includes('ioc')) return <Radar className="h-4 w-4" />;
  if (key.includes('directory')) return <Server className="h-4 w-4" />;
  if (key.includes('tcp') || key.includes('dns')) return <Network className="h-4 w-4" />;
  if (key.includes('http')) return <Globe className="h-4 w-4" />;
  if (key.includes('firewall')) return <Flame className="h-4 w-4" />;
  if (key.includes('ids')) return <Lock className="h-4 w-4" />;
  if (key.includes('windows')) return <FileText className="h-4 w-4" />;
  if (key.includes('wireshark')) return <Wifi className="h-4 w-4" />;
  if (key.includes('virustotal')) return <Shield className="h-4 w-4" />;
  if (key.includes('abuse')) return <ShieldAlert className="h-4 w-4" />;
  if (key.includes('communication')) return <MessageSquare className="h-4 w-4" />;
  if (key.includes('team')) return <Users className="h-4 w-4" />;
  if (key.includes('decision')) return <Layers className="h-4 w-4" />;
  return <Shield className="h-4 w-4" />;
}

export default function App() {
  const [theme, setTheme] = useState<'sapphire' | 'amber' | 'teal' | 'crimson'>(() =>
    safeLoad<'sapphire' | 'amber' | 'teal' | 'crimson'>('manoj_portfolio_theme_v1', 'sapphire')
  );
  const [portraitSrc, setPortraitSrc] = useState(DEMO_IMAGES.portrait);
  const [activeSection, setActiveSection] = useState('home');
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [activeLabId, setActiveLabId] = useState(SOC_LAB_TOPICS[0].id);
  const [activeMilestoneId, setActiveMilestoneId] = useState(JOURNEY_MILESTONES[2].id);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('manoj_portfolio_theme_v1', JSON.stringify(theme));
    } catch {
      // Ignore storage quota
    }
  }, [theme]);

  const [syncedProjects, setSyncedProjects] = useState<ProjectItem[]>(() =>
    safeLoad<ProjectItem[]>(STORAGE_KEYS.syncedProjects, [])
  );
  const [addedCerts, setAddedCerts] = useState<CertificationItem[]>(() =>
    safeLoad<CertificationItem[]>(STORAGE_KEYS.addedCerts, [])
  );
  const [profileLinks, setProfileLinks] = useState<ProfileLinks>(() =>
    safeLoad<ProfileLinks>(STORAGE_KEYS.profileLinks, {
      githubUsername: '',
      linkedinUrl: PROFILE.linkedinUrl,
      autoSyncEnabled: true,
    })
  );
  const [addProjectOpen, setAddProjectOpen] = useState(false);

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderMsg, setSenderMsg] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSent, setFormSent] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    [...NAV_ITEMS.map((i) => i.id), 'contact'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.syncedProjects, JSON.stringify(syncedProjects));
    } catch {
      // Ignore storage quota
    }
  }, [syncedProjects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.addedCerts, JSON.stringify(addedCerts));
    } catch {
      // Ignore storage quota
    }
  }, [addedCerts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profileLinks, JSON.stringify(profileLinks));
    } catch {
      // Ignore storage quota
    }
  }, [profileLinks]);

  const allProjects = useMemo(() => [...syncedProjects, ...INITIAL_PROJECTS], [syncedProjects]);
  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return allProjects;
    return allProjects.filter((p) => p.category === activeCategory);
  }, [allProjects, activeCategory]);

  const allCertifications = useMemo(
    () => [...addedCerts, ...INITIAL_CERTIFICATIONS],
    [addedCerts]
  );

  const activeLab = SOC_LAB_TOPICS.find((t) => t.id === activeLabId) ?? SOC_LAB_TOPICS[0];
  const activeMilestone =
    JOURNEY_MILESTONES.find((m) => m.id === activeMilestoneId) ?? JOURNEY_MILESTONES[0];

  const handleImportProject = (project: ProjectItem) => {
    setSyncedProjects((prev) => (prev.some((p) => p.id === project.id) ? prev : [project, ...prev]));
    setActiveCategory('All');
  };

  const handleRemoveSyncedProject = (id: string) => {
    setSyncedProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddCertification = (cert: CertificationItem) => {
    setAddedCerts((prev) => [cert, ...prev]);
  };

  const handleRemoveAddedCert = (id: string) => {
    setAddedCerts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderEmail.trim() || !senderMsg.trim()) {
      setFormError('Please fill in your name, email, and message.');
      return;
    }
    if (!senderEmail.includes('@')) {
      setFormError('Enter a valid email address.');
      return;
    }
    setFormError(null);
    setFormSent(true);
    setSenderName('');
    setSenderEmail('');
    setSenderMsg('');
  };

  return (
    <div className="relative isolate min-h-screen overflow-x-clip text-[#F1F5F9]" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* On-trend obsidian-black cybersecurity background design */}
      <CyberBackground />

      <FloatingNav activeSection={activeSection} />

      <main>
        {/* SECTION 1: HERO — Prominent Photo in Front + Realistic Auto-Rotating 3D Earth */}
        <section
          id="home"
          className="relative flex min-h-screen flex-col justify-between px-6 pb-10 pt-24 sm:px-10 lg:pt-28"
        >
          <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 lg:grid-cols-12">
            {/* Left: Crisp Display Headline + Prominent Portrait Right in Front */}
            <div className="lg:col-span-6">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="font-mono text-xs text-slate-400">
                  {PROFILE.location} <span className="mx-1.5 text-slate-600">·</span>{' '}
                  {PROFILE.availability}
                </p>

                <h1 className="mt-4 font-display text-[clamp(2.5rem,5vw,4.35rem)] font-semibold leading-[1.03] tracking-[-0.03em] text-white">
                  Manoj R.{' '}
                  <span className="accent-gradient-text block">
                    SOC Analyst.
                  </span>
                </h1>

                <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-400">
                  {PROFILE.lead}
                </p>

                {/* Primary CTAs */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href="#projects"
                    className="accent-bg inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>Projects</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#certifications"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-5 py-3 text-sm font-medium text-white transition-colors hover:border-white/35 whitespace-nowrap"
                  >
                    <span>View Certificates</span>
                  </a>
                </div>
              </motion.div>

              {/* Prominent Front-Page Portrait Card (Manoj asked for his photo in front & first page!) */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-end"
              >
                <PhotoUploadSlot src={portraitSrc} onChange={setPortraitSrc} variant="hero" />

                <div className="space-y-4 pb-2 text-xs text-slate-400">
                  <div>
                    <p className="accent-text font-mono text-[11px]">Certified SOC Analyst (L1)</p>
                    <p className="mt-1.5 max-w-[230px] leading-relaxed">
                      BCA (2022–2025) &amp; MCA (2025–2027) at Bangalore University · Texial Institute, Bangalore.
                    </p>
                  </div>

                  {/* Compact live color palette preview switcher */}
                  <div>
                    <p className="mb-2 font-mono text-[11px] text-slate-500">Preview Color Theme</p>
                    <div className="flex items-center gap-2">
                      {(
                        [
                          { id: 'sapphire', label: 'Sapphire', swatch: '#3B82F6' },
                          { id: 'amber', label: 'Amber', swatch: '#F59E0B' },
                          { id: 'teal', label: 'Teal', swatch: '#14B8A6' },
                          { id: 'crimson', label: 'Crimson', swatch: '#F43F5E' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTheme(opt.id)}
                          title={opt.label}
                          aria-label={`Switch to ${opt.label} color theme`}
                          className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform hover:scale-110 ${
                            theme === opt.id ? 'border-white scale-110' : 'border-white/20'
                          }`}
                        >
                          <span
                            className="h-4 w-4 rounded-full"
                            style={{ backgroundColor: opt.swatch }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right: Photorealistic Automatically Rotating 3D Earth */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <EarthGlobe nodes={NETWORK_NODES} arcs={NETWORK_ARCS} />
            </motion.div>
          </div>

          {/* Minimal 4-Column Quick-Fact Strip */}
          <div className="mx-auto mt-10 w-full max-w-7xl border-t border-white/10 pt-6">
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              {PROFILE.heroFacts.map((fact) => (
                <div key={fact.label} className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03]">
                    {renderFactIcon(fact.icon)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500">{fact.label}</p>
                    <p className="truncate font-display text-sm font-medium text-white">
                      {fact.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 2: ABOUT ME */}
        <motion.section
          {...REVEAL_PROPS}
          id="about"
          className="border-t border-white/[0.07] px-6 py-24 sm:px-10"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">01 · About</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Focused on clear detection and calm triage.
            </h2>

            <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <PhotoUploadSlot src={portraitSrc} onChange={setPortraitSrc} variant="about" />
              </div>

              <div className="glass-surface flex flex-col justify-between rounded-3xl p-8 sm:p-10 lg:col-span-7">
                <div className="space-y-5 text-base leading-relaxed text-slate-300">
                  {PROFILE.aboutParagraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>

                <div className="mt-10 grid gap-6 border-t border-white/10 pt-7 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-500">Education</p>
                    <p className="mt-1 text-sm font-medium text-white">
                      MCA (2025–2027) · BCA (2022–2025)
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">Bangalore University, India</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Certification</p>
                    <p className="mt-1 text-sm font-medium text-white">
                      Certified SOC Analyst (L1)
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">Texial Institute, Bangalore</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* SECTION 3: SKILLS */}
        <motion.section
          {...REVEAL_PROPS}
          id="skills"
          className="border-t border-white/[0.07] px-6 py-24 sm:px-10"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">02 · Skills</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Technical stack &amp; blue-team fundamentals.
            </h2>

            <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {CORE_SKILL_BADGES.map((skill) => (
                <div
                  key={skill.id}
                  className="glass-surface glass-surface-hover flex flex-col items-center rounded-3xl p-6 text-center"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05]">
                    {renderSkillIcon(skill.icon)}
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-white">
                    {skill.name}
                  </h3>
                  <p className="accent-text mt-0.5 font-mono text-[11px]">{skill.level}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{skill.focus}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {CAPABILITY_GROUPS.map((group) => (
                <div
                  key={group.number}
                  className="glass-surface rounded-3xl p-6 sm:p-7"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="accent-text font-mono text-[11px] tabular-nums">{group.number}</p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-white">
                        {group.title}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {group.description}
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    {group.items.map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 transition-colors hover:border-white/25 hover:bg-white/[0.06]"
                      >
                        <div className="accent-text flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                          {renderCapabilityIcon(item)}
                        </div>
                        <span className="truncate text-xs font-medium text-slate-100">
                          {item}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* SECTION 4: PROJECTS */}
        <motion.section
          {...REVEAL_PROPS}
          id="projects"
          className="border-t border-white/[0.07] px-6 py-24 sm:px-10"
        >
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="font-mono text-xs text-slate-500">03 · Projects</p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Selected labs &amp; security builds.
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        activeCategory === cat
                          ? 'bg-white text-[#04060A]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setAddProjectOpen(true)}
                  className="accent-bg inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Project</span>
                </button>
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="glass-surface mt-12 flex flex-col items-center justify-center rounded-3xl border-dashed border-white/15 px-6 py-20 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                  <Terminal className="accent-text h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-white">
                  No Projects in {activeCategory} Yet
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                  Add a new lab build here directly or connect your GitHub username below to import repositories automatically.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAddProjectOpen(true)}
                    className="accent-bg inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCategory('All')}
                    className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-slate-200 hover:border-white/35"
                  >
                    Show All
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-12 grid gap-6 md:grid-cols-2">
                {filteredProjects.map((project) => {
                  const showFallback = !project.image || failedImages[project.id];
                  return (
                    <article
                      key={project.id}
                      className="glass-surface glass-surface-hover group flex flex-col overflow-hidden rounded-3xl"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#070A10]">
                        {!showFallback ? (
                          <img
                            src={project.image}
                            alt={project.title}
                            referrerPolicy="no-referrer"
                            onError={() => setFailedImages((p) => ({ ...p, [project.id]: true }))}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-[#04060A] p-6">
                            <Terminal className="accent-text mb-2 h-8 w-8" />
                            <p className="font-mono text-xs text-slate-500">{project.category}</p>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-mono text-[11px] text-slate-400">
                              {project.category} · {project.date}
                            </p>
                            {(project.source === 'GitHub Sync' || project.source === 'Added') && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSyncedProject(project.id)}
                                className="text-slate-500 hover:text-amber-300"
                                aria-label={`Remove ${project.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <h3 className="mt-2 font-display text-xl font-semibold text-white">
                            {project.title}
                          </h3>
                          <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                            {project.summary}
                          </p>
                          <p className="mt-4 font-mono text-xs text-slate-500">
                            {project.tools.join(' · ')}
                          </p>
                        </div>

                        <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                          <button
                            type="button"
                            onClick={() => setSelectedProject(project)}
                            className="accent-text inline-flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-80"
                          >
                            <span>View Case Study</span>
                            <ArrowUpRight className="h-4 w-4" />
                          </button>
                          {project.repoUrl && (
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                            >
                              <span>GitHub</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </motion.section>

        {/* SECTION 5: SOC LAB */}
        <motion.section
          {...REVEAL_PROPS}
          id="soc-lab"
          className="border-t border-white/[0.07] px-6 py-24 sm:px-10"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">04 · SOC Lab</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Hands-on investigation modules.
            </h2>

            <div className="mt-12 grid gap-6 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-5">
                {SOC_LAB_TOPICS.map((topic) => {
                  const active = topic.id === activeLab.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setActiveLabId(topic.id)}
                      className={`flex w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left transition-all ${
                        active
                          ? 'border-white/25 bg-white/[0.07] text-white'
                          : 'border-white/[0.06] bg-transparent text-slate-400 hover:border-white/15 hover:text-white'
                      }`}
                    >
                      <div>
                        <p className="font-display text-sm font-semibold">{topic.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{topic.subtitle}</p>
                      </div>
                      <ArrowUpRight
                        className={`h-4 w-4 shrink-0 ${active ? 'accent-text' : 'text-slate-600'}`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="glass-surface flex flex-col justify-between rounded-3xl p-7 sm:p-9 lg:col-span-7">
                <div>
                  <p className="accent-text font-mono text-xs">Lab Walkthrough</p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-white">
                    {activeLab.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{activeLab.summary}</p>

                  <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#04060A]">
                    <div className="border-b border-white/10 px-4 py-2 font-mono text-[11px] text-slate-400">
                      {activeLab.queryLabel}
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                      <code>{activeLab.query}</code>
                    </pre>
                  </div>

                  <ul className="mt-5 space-y-2 text-sm text-slate-400">
                    {activeLab.outcomes.map((o, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check className="accent-text mt-0.5 h-4 w-4 shrink-0" />
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Clean minimal bar indicator */}
                <div className="mt-8 flex h-14 items-end gap-1.5 border-t border-white/10 pt-5" aria-hidden="true">
                  {activeLab.barHeights.map((h, i) => (
                    <motion.div
                      key={`${activeLab.id}-${i}`}
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.35, delay: i * 0.025 }}
                      style={{
                        height: `${h}%`,
                        transformOrigin: 'bottom',
                        background: 'linear-gradient(to top, rgba(255,255,255,0.12), var(--accent-bright))',
                      }}
                      className="flex-1 rounded-t-sm"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* SECTION 6: CERTIFICATIONS SLIDES */}
        <motion.section
          {...REVEAL_PROPS}
          id="certifications"
          className="border-t border-white/[0.07] px-6 py-24 sm:px-10"
        >
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs text-slate-500">05 · Certificates</p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Credentials &amp; certifications.
                </h2>
                <p className="mt-2 max-w-xl text-sm text-slate-400 sm:text-base">
                  Browse earned and upcoming credentials as interactive slides.
                </p>
              </div>
              <a
                href="#upload-certificate"
                className="accent-bg inline-flex items-center justify-center gap-2 self-start rounded-full px-5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap sm:self-auto"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Certificate</span>
              </a>
            </div>

            <div className="mt-10">
              <CertificationCarousel
                certifications={allCertifications}
                onRemoveAdded={handleRemoveAddedCert}
              />
            </div>
          </div>
        </motion.section>

        {/* SECTION 7: JOURNEY */}
        <motion.section
          {...REVEAL_PROPS}
          id="journey"
          className="border-t border-white/[0.07] px-6 py-24 sm:px-10"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">06 · Journey</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Academic &amp; SOC analyst path.
            </h2>

            <div className="glass-surface mt-12 rounded-3xl p-7 sm:p-10">
              <div className="relative grid gap-8 md:grid-cols-4">
                <div
                  className="pointer-events-none absolute left-8 right-8 top-7 hidden h-px bg-white/15 md:block"
                  aria-hidden="true"
                />

                {JOURNEY_MILESTONES.map((m) => {
                  const active = m.id === activeMilestone.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveMilestoneId(m.id)}
                      className="relative flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
                    >
                      <div
                        className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-full border transition-all ${
                          active
                            ? 'accent-bg border-transparent shadow-lg'
                            : 'border-white/15 bg-[#090D14] text-slate-300 hover:border-white/40'
                        }`}
                      >
                        {renderMilestoneIcon(m.icon)}
                      </div>
                      <p className="mt-4 font-mono text-xs text-slate-400">{m.year}</p>
                      <p className="mt-1 font-display text-base font-semibold text-white">
                        {m.title}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 rounded-2xl border border-white/10 bg-black/35 p-6 text-center">
                <p className="accent-text font-mono text-xs">
                  {activeMilestone.year} · {activeMilestone.title}
                </p>
                <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                  {activeMilestone.detail}
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* SECTION 8: AUTO-SYNC */}
        <motion.section
          {...REVEAL_PROPS}
          id="sync"
          className="border-t border-white/[0.07] px-6 py-24 sm:px-10"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">07 · Auto-Sync</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              GitHub &amp; LinkedIn updates.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-400 sm:text-base">
              Keep your portfolio current with live GitHub repository sync and quick certificate updates.
            </p>

            <div className="mt-10">
              <SyncHub
                profileLinks={profileLinks}
                onSaveLinks={setProfileLinks}
                onImportProject={handleImportProject}
                importedRepoIds={syncedProjects.map((p) => p.id)}
                onAddCertification={handleAddCertification}
              />
            </div>
          </div>
        </motion.section>

        {/* SECTION 9: CONTACT */}
        <motion.section
          {...REVEAL_PROPS}
          id="contact"
          className="border-t border-white/[0.07] px-6 py-24 sm:px-10"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">08 · Contact</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Let’s connect.
            </h2>

            <div className="mt-12 grid gap-6 lg:grid-cols-12">
              <div className="glass-surface flex flex-col justify-between rounded-3xl p-8 lg:col-span-5">
                <div>
                  <p className="text-sm leading-relaxed text-slate-400">
                    Open to SOC Analyst L1 roles, internships, and cybersecurity collaborations in Bangalore or remote.
                  </p>

                  <div className="mt-7 space-y-4 text-sm text-slate-200">
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-slate-400" />
                      <span>{PROFILE.email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-slate-400" />
                      <span>{PROFILE.phone}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      <span>{PROFILE.location}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex items-center gap-3 border-t border-white/10 pt-6">
                  <a
                    href={profileLinks.linkedinUrl || '#sync'}
                    target={profileLinks.linkedinUrl ? '_blank' : undefined}
                    rel={profileLinks.linkedinUrl ? 'noopener noreferrer' : undefined}
                    title={profileLinks.linkedinUrl ? 'Open LinkedIn Profile' : 'Add LinkedIn URL in Auto-Sync'}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-slate-200 transition-colors hover:bg-white hover:text-[#04060A]"
                    aria-label="LinkedIn"
                  >
                    <Linkedin className="h-4 w-4" />
                  </a>
                  <a
                    href={profileLinks.githubUsername ? `https://github.com/${profileLinks.githubUsername}` : '#sync'}
                    target={profileLinks.githubUsername ? '_blank' : undefined}
                    rel={profileLinks.githubUsername ? 'noopener noreferrer' : undefined}
                    title={profileLinks.githubUsername ? `github.com/${profileLinks.githubUsername}` : 'Add GitHub username in Auto-Sync'}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-slate-200 transition-colors hover:bg-white hover:text-[#04060A]"
                    aria-label="GitHub"
                  >
                    <Github className="h-4 w-4" />
                  </a>
                  <a
                    href={PROFILE.xUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-sm font-bold text-slate-200 transition-colors hover:bg-white hover:text-[#04060A]"
                    aria-label="X"
                  >
                    𝕏
                  </a>
                </div>
              </div>

              <form
                onSubmit={handleContactSubmit}
                className="glass-surface rounded-3xl p-8 lg:col-span-7"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-300" htmlFor="contact-name">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Recruiter or hiring manager"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-300" htmlFor="contact-email">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="mb-1.5 block text-xs text-slate-300" htmlFor="contact-msg">
                    Message
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    value={senderMsg}
                    onChange={(e) => setSenderMsg(e.target.value)}
                    placeholder="Write your message here..."
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-white/40 focus:outline-none"
                  />
                </div>

                {formError && <p className="mt-3 text-xs text-amber-300">{formError}</p>}
                {formSent && (
                  <p className="accent-text mt-3 flex items-center gap-1.5 text-xs">
                    <Check className="h-4 w-4" />
                    <span>Message validated in preview mode!</span>
                  </p>
                )}

                <button
                  type="submit"
                  className="accent-bg mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors"
                >
                  <span>Send Message</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </motion.section>
      </main>

      <footer className="border-t border-white/[0.07] px-6 py-8 sm:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} {PROFILE.fullName} · SOC Analyst Portfolio</p>
          <p className="font-mono">{PROFILE.motto}</p>
        </div>
      </footer>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      <AddProjectModal
        open={addProjectOpen}
        onClose={() => setAddProjectOpen(false)}
        onAdd={handleImportProject}
      />
    </div>
  );
}
