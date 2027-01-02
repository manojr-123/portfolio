# Manoj R — SOC Analyst Portfolio

Responsive personal portfolio for **Manoj R**, final-year MCA student at Bangalore University and Certified SOC Analyst (L1) focused on security monitoring, log analysis, packet inspection, and incident triage.

## Highlights

- **Interactive Cyber Earth Network** — Slow 360° rotating emerald-green & gold 3D globe built with Three.js and real `world-atlas` geography, deep-space starfield, tilted golden orbital rings, live country-to-country attack/defense wave arcs, drag/touch rotation, and tap-to-trace shockwave ripples.
- **SOC Lab Walkthroughs** — Interactive SPL queries, Windows/Sysmon event focus, Wireshark display filters, and IOC triage checklist.
- **Project Case Studies** — Detailed modal writeups covering hands-on SIEM and network analysis labs with one-click snippet copy.
- **Verified Certifications Carousel** — Interactive slide viewer with direct PDF access and verification links.
- **Responsive Read-Only Experience** — Smooth transitions, scroll progress bar, animated navigation drawer, and responsive layout across phones, tablets, laptops, and desktops.

## Tech Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Three.js + `topojson-client` + `world-atlas`
- Framer Motion
- Lucide React Icons

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Automatic GitHub Project Sync (Read-Only for Visitors)

Visitors **never** see any edit, add, or upload controls. To make new public GitHub repositories appear automatically in your **Projects** section whenever you push them:

1. Open `src/data/portfolioData.ts`.
2. Fill in `PROFILE.githubUsername` (for example: `'your-github-handle'`) and `PROFILE.linkedinUrl` (for example: `'https://www.linkedin.com/in/your-handle'`).
3. Commit and push — your portfolio will automatically fetch and categorize your latest public repositories via the GitHub API.

*(Note: LinkedIn does not allow unauthenticated public websites to auto-import posts or certificates due to platform API restrictions. Add new certificates to `INITIAL_CERTIFICATIONS` in `src/data/portfolioData.ts` and link your PDF inside `public/`.)*

## Contact

- **Email:** manojravi951317@gmail.com
- **Location:** Bangalore, India
