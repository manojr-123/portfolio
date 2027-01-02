/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUp,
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
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Network,
  Radar,
  Rocket,
  Search,
  Server,
  Shield,
  ShieldAlert,
  Target,
  Terminal,
  Trophy,
  Users,
  Wifi,
} from 'lucide-react';
import FloatingNav, { NAV_ITEMS } from './components/FloatingNav';
import EarthGlobe from './components/EarthGlobe';
import PhotoUploadSlot from './components/PhotoUploadSlot';
import CertificationCarousel from './components/CertificationCarousel';
import ProjectModal from './components/ProjectModal';
import CyberBackground from './components/CyberBackground';
import { fetchGitHubProjects } from './lib/githubSync';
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
  type ProjectCategory,
  type ProjectItem,
} from './data/portfolioData';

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
  const [activeSection, setActiveSection] = useState('home');
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [activeLabId, setActiveLabId] = useState(SOC_LAB_TOPICS[0].id);
  const [activeMilestoneId, setActiveMilestoneId] = useState(JOURNEY_MILESTONES[2].id);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderMsg, setSenderMsg] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSent, setFormSent] = useState(false);
  const [formSending, setFormSending] = useState(false);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [gmailFallbackUrl, setGmailFallbackUrl] = useState<string | null>(null);
  const [botField, setBotField] = useState('');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [githubProjects, setGithubProjects] = useState<ProjectItem[]>([]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    if (!PROFILE.githubUsername.trim()) return;
    fetchGitHubProjects(
      PROFILE.githubUsername,
      PROFILE.hiddenGithubRepos,
      PROFILE.maxGithubProjects
    ).then((items) => {
      if (active && items.length > 0) {
        setGithubProjects(items);
      }
    });
    return () => {
      active = false;
    };
  }, []);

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

  const allProjects = useMemo(() => {
    const seen = new Set(INITIAL_PROJECTS.map((p) => p.title.toLowerCase()));
    const merged = githubProjects.filter((p) => !seen.has(p.title.toLowerCase()));
    return [...INITIAL_PROJECTS, ...merged];
  }, [githubProjects]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return allProjects;
    return allProjects.filter((p) => p.category === activeCategory);
  }, [allProjects, activeCategory]);

  const resolvedGithubUrl =
    PROFILE.githubUrl ||
    (PROFILE.githubUsername.trim()
      ? `https://github.com/${PROFILE.githubUsername.trim().replace(/^@/, '')}`
      : '');

  const activeLab = SOC_LAB_TOPICS.find((t) => t.id === activeLabId) ?? SOC_LAB_TOPICS[0];
  const activeMilestone =
    JOURNEY_MILESTONES.find((m) => m.id === activeMilestoneId) ?? JOURNEY_MILESTONES[0];

  const gmailComposeBase = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(PROFILE.email)}`;

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (botField) return;
    if (!senderName.trim() || !senderEmail.trim() || !senderMsg.trim()) {
      setFormError('Please fill in your name, email, and message.');
      setFormSent(false);
      setFormNotice(null);
      setGmailFallbackUrl(null);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setFormError('Enter a valid email address.');
      setFormSent(false);
      setFormNotice(null);
      setGmailFallbackUrl(null);
      return;
    }

    const name = senderName.trim();
    const email = senderEmail.trim();
    const message = senderMsg.trim();
    const subject = `Portfolio Message from ${name}`;
    const composeUrl = `${gmailComposeBase}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\n\n${message}`
    )}`;

    setFormError(null);
    setFormSent(false);
    setFormNotice(null);
    setGmailFallbackUrl(null);
    setFormSending(true);

    try {
      const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(PROFILE.email)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          message,
          _subject: subject,
          _replyto: email,
          _captcha: 'false',
          _template: 'table',
        }),
      });

      const result = (await response.json().catch(() => ({}))) as {
        success?: string | boolean;
        message?: string;
      };
      const msgText = String(result.message ?? '').toLowerCase();

      if (msgText.includes('activat')) {
        setFormNotice(
          `One-time setup: please open the activation email sent to ${PROFILE.email} and click "Activate Form". After that, all messages arrive directly in your inbox.`
        );
        setGmailFallbackUrl(composeUrl);
        return;
      }

      if (!response.ok || result.success === false || result.success === 'false') {
        throw new Error(result.message || 'Delivery failed');
      }

      setFormSent(true);
      setSenderName('');
      setSenderEmail('');
      setSenderMsg('');
    } catch {
      setFormError('Direct delivery is blocked in this browser/preview. Click below to send directly via Gmail:');
      setGmailFallbackUrl(composeUrl);
    } finally {
      setFormSending(false);
    }
  };

  return (
    <div className="relative isolate min-h-screen overflow-x-clip text-[#F1F5F9]" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* On-trend obsidian-black cybersecurity background design */}
      <CyberBackground />

      <FloatingNav activeSection={activeSection} />

      <main>
        {/* SECTION 1: HERO — Prominent Photo in Front + Earthrise Over a Starry Cosmos */}
        <section
          id="home"
          className="relative flex min-h-screen flex-col justify-between px-4 pb-10 pt-22 sm:px-8 sm:pt-24 lg:px-10 lg:pt-28"
        >
          <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Crisp Display Headline + Prominent Portrait Right in Front */}
            <div className="lg:col-span-6">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="font-mono text-[11px] text-slate-400 sm:text-xs">
                  {PROFILE.location} <span className="mx-1.5 text-slate-600">·</span>{' '}
                  {PROFILE.availability}
                </p>

                <h1 className="mt-3 font-display text-[clamp(2.25rem,5.2vw,4.35rem)] font-semibold leading-[1.03] tracking-[-0.03em] text-white sm:mt-4">
                  Manoj R.{' '}
                  <span className="accent-gradient-text block">
                    SOC Analyst.
                  </span>
                </h1>

                <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-400 sm:mt-5 sm:text-base">
                  {PROFILE.lead}
                </p>

                {/* Primary CTAs */}
                <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-7">
                  <a
                    href="#projects"
                    className="accent-bg inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap sm:px-6 sm:py-3"
                  >
                    <span>Projects</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#certifications"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/35 whitespace-nowrap sm:py-3"
                  >
                    <span>View Certificates</span>
                  </a>
                </div>
              </motion.div>

              {/* Prominent Front-Page Portrait Card */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="mt-8 flex flex-col items-center gap-4 text-center sm:mt-9 sm:flex-row sm:items-end sm:gap-5 sm:text-left"
              >
                <PhotoUploadSlot src={DEMO_IMAGES.portrait} variant="hero" />

                <div className="space-y-2 pb-1 text-xs text-slate-400 sm:pb-2">
                  <p className="accent-text font-mono text-[11px]">Certified SOC Analyst (L1)</p>
                  <p className="max-w-[260px] leading-relaxed">
                    BCA (2022–2025) &amp; MCA (2025–2027) at Bangalore University · Texial Institute, Bangalore.
                  </p>
                </div>
              </motion.div>
            </div>

            {/* Right: Earthrise Over a Starry Cosmos */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <EarthGlobe nodes={NETWORK_NODES} arcs={NETWORK_ARCS} />
            </motion.div>
          </div>

          {/* Responsive Quick-Fact Strip */}
          <div className="mx-auto mt-10 w-full max-w-7xl border-t border-white/10 pt-6">
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {PROFILE.heroFacts.map((fact) => (
                <div key={fact.label} className="flex items-center gap-2.5 sm:gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03]">
                    {renderFactIcon(fact.icon)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500">{fact.label}</p>
                    <p className="truncate font-display text-xs font-medium text-white sm:text-sm">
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
          className="border-t border-white/[0.07] px-4 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">01 · About</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Focused on clear detection and calm triage.
            </h2>

            <div className="mt-10 grid items-stretch gap-6 sm:mt-12 sm:gap-8 lg:grid-cols-12">
              <div className="mx-auto w-full max-w-[380px] lg:col-span-5 lg:mx-0 lg:max-w-none">
                <PhotoUploadSlot src={DEMO_IMAGES.portrait} variant="about" />
              </div>

              <div className="glass-surface flex flex-col justify-between rounded-3xl p-6 sm:p-10 lg:col-span-7">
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
          className="border-t border-white/[0.07] px-4 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">02 · Skills</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Technical stack &amp; blue-team fundamentals.
            </h2>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
              {CORE_SKILL_BADGES.map((skill) => (
                <div
                  key={skill.id}
                  className="glass-surface glass-surface-hover flex flex-col items-center rounded-3xl p-4 text-center sm:p-6"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] sm:h-14 sm:w-14">
                    {renderSkillIcon(skill.icon)}
                  </div>
                  <h3 className="mt-3 font-display text-sm font-semibold text-white sm:mt-4 sm:text-base">
                    {skill.name}
                  </h3>
                  <p className="accent-text mt-0.5 font-mono text-[11px]">{skill.level}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:mt-2">{skill.focus}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 grid gap-5 sm:mt-10 sm:gap-6 md:grid-cols-2">
              {CAPABILITY_GROUPS.map((group) => (
                <div
                  key={group.number}
                  className="glass-surface rounded-3xl p-5 sm:p-7"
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
                  <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {group.items.map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5 transition-colors hover:border-white/25 hover:bg-white/[0.06]"
                      >
                        <div className="accent-text flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                          {renderCapabilityIcon(item)}
                        </div>
                        <span className="text-xs font-medium text-slate-100">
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
          className="border-t border-white/[0.07] px-4 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col justify-between gap-5 sm:gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="font-mono text-xs text-slate-500">03 · Projects</p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Selected labs &amp; security builds.
                </h2>
              </div>

              <div className="flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1 sm:rounded-full">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap sm:px-3.5 sm:text-xs ${
                      activeCategory === cat
                        ? 'bg-white text-[#04060A]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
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
                  More hands-on lab builds will be published here soon.
                </p>
                <div className="mt-6">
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

                      <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
                        <div>
                          <p className="font-mono text-[11px] text-slate-400">
                            {project.category} · {project.date}
                          </p>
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
          className="border-t border-white/[0.07] px-4 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24"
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

              <div className="glass-surface flex flex-col justify-between rounded-3xl p-5 sm:p-8 lg:col-span-7 lg:p-9">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeLab.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <p className="accent-text font-mono text-xs">Lab Walkthrough</p>
                    <h3 className="mt-2 font-display text-2xl font-semibold text-white">
                      {activeLab.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">{activeLab.summary}</p>

                    <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#020605]">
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
                  </motion.div>
                </AnimatePresence>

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
                        background: 'linear-gradient(to top, rgba(16,185,129,0.22), var(--accent-bright))',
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
          className="border-t border-white/[0.07] px-4 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div>
              <p className="font-mono text-xs text-slate-500">05 · Certificates</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Credentials &amp; certifications.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-slate-400 sm:text-base">
                Browse verified cybersecurity credentials and training certificates.
              </p>
            </div>

            <div className="mt-10">
              <CertificationCarousel certifications={INITIAL_CERTIFICATIONS} />
            </div>
          </div>
        </motion.section>

        {/* SECTION 7: JOURNEY */}
        <motion.section
          {...REVEAL_PROPS}
          id="journey"
          className="border-t border-white/[0.07] px-4 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">06 · Journey</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Academic &amp; SOC analyst path.
            </h2>

            <div className="glass-surface mt-10 rounded-3xl p-5 sm:mt-12 sm:p-10">
              <div className="relative grid grid-cols-2 gap-6 md:grid-cols-4 md:gap-8">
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
                      className="relative flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-emerald-400"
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

              <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-black/35 p-6 text-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeMilestone.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <p className="accent-text font-mono text-xs">
                      {activeMilestone.year} · {activeMilestone.title}
                    </p>
                    <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                      {activeMilestone.detail}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.section>

        {/* SECTION 7: CONTACT */}
        <motion.section
          {...REVEAL_PROPS}
          id="contact"
          className="border-t border-white/[0.07] px-4 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <p className="font-mono text-xs text-slate-500">07 · Contact</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Let’s connect.
            </h2>

            <div className="mt-10 grid gap-5 sm:mt-12 sm:gap-6 lg:grid-cols-12">
              <div className="glass-surface flex flex-col justify-between rounded-3xl p-6 sm:p-8 lg:col-span-5">
                <div>
                  <p className="text-sm leading-relaxed text-slate-400">
                    Open to SOC Analyst L1 roles, internships, and cybersecurity collaborations in Bangalore or remote.
                  </p>

                  <div className="mt-7 space-y-4 text-sm text-slate-200">
                    <a
                      href={gmailComposeBase}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 transition-colors hover:text-white"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span className="break-all">{PROFILE.email}</span>
                    </a>
                    <div className="flex items-center gap-3">
                      <MapPin className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{PROFILE.location}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex items-center gap-3 border-t border-white/10 pt-6">
                  <a
                    href={PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="LinkedIn Profile"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-slate-200 transition-colors hover:border-emerald-300/60 hover:bg-emerald-400 hover:text-[#02120d]"
                    aria-label="LinkedIn"
                  >
                    <Linkedin className="h-4 w-4" />
                  </a>
                  <a
                    href={resolvedGithubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="GitHub Profile"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-slate-200 transition-colors hover:border-emerald-300/60 hover:bg-emerald-400 hover:text-[#02120d]"
                    aria-label="GitHub"
                  >
                    <Github className="h-4 w-4" />
                  </a>
                  <a
                    href={gmailComposeBase}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open Gmail"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-slate-200 transition-colors hover:border-emerald-300/60 hover:bg-emerald-400 hover:text-[#02120d]"
                    aria-label="Gmail"
                  >
                    <Mail className="h-4 w-4" />
                  </a>
                </div>
              </div>

              <form
                onSubmit={handleContactSubmit}
                className="glass-surface rounded-3xl p-6 sm:p-8 lg:col-span-7"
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
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-base text-white placeholder-slate-500 focus:border-white/40 focus:outline-none sm:text-sm"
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
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-base text-white placeholder-slate-500 focus:border-white/40 focus:outline-none sm:text-sm"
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
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-base text-white placeholder-slate-500 focus:border-white/40 focus:outline-none sm:text-sm"
                  />
                </div>

                {/* Hidden spam honeypot field */}
                <input
                  type="text"
                  name="_honey"
                  tabIndex={-1}
                  autoComplete="off"
                  value={botField}
                  onChange={(e) => setBotField(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                {formError && <p className="mt-3 text-xs text-amber-300">{formError}</p>}
                {formNotice && <p className="mt-3 text-xs text-amber-200">{formNotice}</p>}
                {gmailFallbackUrl && (
                  <a
                    href={gmailFallbackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 underline underline-offset-4 hover:text-emerald-200"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Open pre-filled message in Gmail</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {formSent && (
                  <p className="accent-text mt-3 flex items-center gap-1.5 text-xs">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>Message sent directly to {PROFILE.email}. Thank you for reaching out!</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={formSending}
                  className="accent-bg mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {formSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Message</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </motion.section>
      </main>

      <footer className="border-t border-white/[0.07] px-4 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} {PROFILE.fullName} · SOC Analyst Portfolio</p>
          <p className="font-mono">{PROFILE.motto}</p>
        </div>
      </footer>

      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="fixed bottom-5 right-5 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-400/25 bg-[#040908]/90 text-emerald-300 shadow-lg backdrop-blur-md transition-colors hover:border-emerald-300 hover:bg-emerald-400 hover:text-[#02120d]"
          >
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </div>
  );
}
