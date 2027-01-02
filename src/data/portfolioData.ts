export interface NetworkNode {
  id: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  role: string;
  protocol: string;
  sampleEvent: string;
  kind: 'hub' | 'telemetry' | 'alert';
}

export interface NetworkArc {
  id: string;
  from: string;
  to: string;
  type: 'telemetry' | 'alert';
  label: string;
  speed: number;
  arcHeight: number;
}

export type ProjectCategory =
  | 'All'
  | 'SIEM & Detection'
  | 'Network Analysis'
  | 'Incident Response'
  | 'App Security';

export interface ProjectItem {
  id: string;
  title: string;
  category: Exclude<ProjectCategory, 'All'>;
  date: string;
  summary: string;
  description: string;
  environment: string;
  image?: string;
  featured?: boolean;
  isDemo?: boolean;
  source: 'Portfolio' | 'GitHub Sync' | 'Added';
  repoUrl?: string;
  tools: string[];
  steps: string[];
  findings: string[];
  snippetLabel: string;
  snippet: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  status: 'Completed' | 'In Progress' | 'Planned';
  credentialId: string;
  subtitle?: string;
  verifyUrl?: string;
  pdfUrl?: string;
  fileType?: 'pdf' | 'image';
  source: 'Portfolio' | 'LinkedIn Sync';
}

export interface SkillBadge {
  id: string;
  name: string;
  icon: 'splunk' | 'siem' | 'python' | 'linux' | 'wireshark';
  level: string;
  focus: string;
}

export interface CapabilityGroup {
  number: string;
  title: string;
  description: string;
  items: string[];
}

export interface SocLabTopic {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  queryLabel: string;
  query: string;
  outcomes: string[];
  barHeights: number[];
}

export interface JourneyMilestone {
  id: string;
  year: string;
  title: string;
  icon: 'rocket' | 'grad' | 'shield' | 'trophy';
  detail: string;
}

export const DEMO_IMAGES = {
  portrait: '/assets/aistudio/photo_b83d6d9e.jpeg',
  resumePdf: '/assets/aistudio/RESUME_68235e95.pdf',
  siemLab: '/src/assets/images/lab_siem_homelab_1798814955834.jpg',
  packetLab: '/src/assets/images/lab_packet_analysis_1798814956723.jpg',
  irLab: '/src/assets/images/lab_incident_response_1798814955855.jpg',
};

export const PROFILE = {
  brand: 'Manoj R',
  fullName: 'Manoj R',
  role: 'Aspiring SOC Analyst',
  targetTitle: 'Aspiring SOC Analyst (L1)',
  motto: 'Detect · Investigate · Defend · Secure',
  quote: 'Securing the Digital Tomorrow...',
  location: 'Bangalore, India',
  email: 'manojravi951317@gmail.com',
  phone: '+91 9513172825',
  // Automatic read-only GitHub project sync + direct profile links
  githubUsername: 'manojr-123',
  githubUrl: 'https://github.com/manojr-123',
  hiddenGithubRepos: [] as string[],
  maxGithubProjects: 8,
  linkedinUrl: 'https://www.linkedin.com/in/manojr95131/',
  youtubeUrl: 'https://youtube.com',
  xUrl: 'https://x.com',
  lead: 'Final-year MCA student at Bangalore University with hands-on exposure to Splunk SIEM, Windows Event Logs, Sysmon, and Wireshark.',
  aboutShort:
    'Certified SOC Analyst (L1) and final-year MCA student focused on security monitoring, log analysis, and alert investigation.',
  aboutParagraphs: [
    'Final-year MCA student with a strong foundation in cybersecurity, computer networks, and operating systems. Gained practical exposure to security monitoring, log analysis, and alert investigation using Splunk, Windows Event Logs, Sysmon, and Wireshark.',
    'Knowledgeable in incident response processes, MITRE ATT&CK, threat identification, and Active Directory fundamentals. Seeking an opportunity to apply technical knowledge and develop practical skills in a Security Operations Centre.',
  ],
  availability: 'Open to SOC Analyst L1 Roles',
  heroFacts: [
    { label: 'Education', value: 'MCA · 2025–2027', icon: 'grad' as const },
    { label: 'Certifications', value: '3 Credentials', icon: 'shield' as const },
    { label: 'Projects', value: '2 Lab Builds', icon: 'laptop' as const },
    { label: 'Core Tools', value: 'Splunk · Wireshark', icon: 'trophy' as const },
  ],
};

export const CORE_SKILL_BADGES: SkillBadge[] = [
  {
    id: 'sk-splunk',
    name: 'Splunk',
    icon: 'splunk',
    level: 'SIEM Tool',
    focus: 'SPL queries, event monitoring & alert investigation',
  },
  {
    id: 'sk-siem',
    name: 'Windows & Sysmon',
    icon: 'siem',
    level: 'Log Analysis',
    focus: 'Event Logs, PowerShell execution & process tracking',
  },
  {
    id: 'sk-wireshark',
    name: 'Wireshark',
    icon: 'wireshark',
    level: 'Network Analysis',
    focus: 'Packet capture, TCP/UDP/DNS & HTTP/HTTPS review',
  },
  {
    id: 'sk-ti',
    name: 'VirusTotal',
    icon: 'linux',
    level: 'Threat Intel',
    focus: 'IOC identification, hash & URL reputation triage',
  },
  {
    id: 'sk-abuse',
    name: 'AbuseIPDB',
    icon: 'python',
    level: 'IOC Lookup',
    focus: 'Source/destination IP checks & severity classification',
  },
];

export const CAPABILITY_GROUPS: CapabilityGroup[] = [
  {
    number: '01.',
    title: 'Security Operations',
    description: 'Core defensive monitoring and structured alert handling inside a Security Operations Centre.',
    items: ['SIEM (Splunk)', 'Alert Triage', 'Incident Lifecycle', 'Severity Classification'],
  },
  {
    number: '02.',
    title: 'Threat Intelligence',
    description: 'Connecting observed activity to adversary techniques and known indicators of compromise.',
    items: ['MITRE ATT&CK', 'OWASP Top 10', 'IOC Identification', 'Active Directory'],
  },
  {
    number: '03.',
    title: 'Networking & Infrastructure',
    description: 'Understanding traffic flows, perimeter defenses, and Windows endpoint telemetry.',
    items: ['TCP/IP & DNS', 'HTTP / HTTPS', 'Firewalls', 'IDS / IPS', 'Windows Logs'],
  },
  {
    number: '04.',
    title: 'Tools & Soft Skills',
    description: 'Practical analyst toolkit paired with clear team communication and escalation discipline.',
    items: ['Splunk', 'Wireshark', 'VirusTotal', 'AbuseIPDB', 'Communication', 'Team Management', 'Decision Making'],
  },
];

export const SOC_LAB_TOPICS: SocLabTopic[] = [
  {
    id: 'lab-splunk',
    title: 'Splunk SIEM Monitoring',
    subtitle: 'SPL queries, alert triage & Windows security events',
    summary:
      'Monitored and analysed Windows security events using Splunk SIEM and Sysmon. Developed SPL queries to spot failed logins, unusual PowerShell execution, and abnormal process behaviour.',
    queryLabel: 'Sample SPL Query',
    query: `index=windows sourcetype=WinEventLog:Security EventCode=4625
| stats count as failed_attempts by Account_Name, Source_Network_Address
| where failed_attempts >= 5
| sort - failed_attempts`,
    outcomes: [
      'Classified security events by severity and mapped findings to MITRE ATT&CK',
      'Documented investigation evidence and recommended response actions',
    ],
    barHeights: [32, 46, 38, 66, 58, 82, 70, 94, 76, 88],
  },
  {
    id: 'lab-windows',
    title: 'Windows Logs & Sysmon',
    subtitle: 'Failed logins, PowerShell & abnormal processes',
    summary:
      'Collected endpoint telemetry to examine authentication patterns, command-line activity, and process trees in an enterprise SOC simulation lab.',
    queryLabel: 'Monitored Event Focus',
    query: `EventCode 4624  - Successful Logon
EventCode 4625  - Failed Logon Attempt
EventCode 4688  - Process Creation
Sysmon Event 1  - Process & CommandLine Visibility
Sysmon Event 3  - Network Connection Telemetry`,
    outcomes: [
      'Investigated unusual PowerShell execution and suspicious parent-child processes',
      'Applied Active Directory fundamentals to evaluate account risk',
    ],
    barHeights: [38, 52, 68, 56, 74, 62, 86, 72, 92, 66],
  },
  {
    id: 'lab-wireshark',
    title: 'Wireshark Traffic Analysis',
    subtitle: 'TCP, UDP, DNS & HTTP/HTTPS investigation',
    summary:
      'Captured and analysed live packet traffic using Wireshark to inspect communication patterns, IP addresses, ports, and unusual connections.',
    queryLabel: 'Wireshark Display Filter',
    query: `tcp.flags.syn == 1 and tcp.flags.ack == 0
dns or http or tls
ip.addr == <suspicious_ip>`,
    outcomes: [
      'Examined source and destination IP addresses, ports, and connection behaviour',
      'Identified unusual communication patterns and documented findings',
    ],
    barHeights: [28, 44, 60, 48, 70, 84, 62, 78, 90, 74],
  },
  {
    id: 'lab-ioc',
    title: 'Threat Intel & IOC Triage',
    subtitle: 'VirusTotal, AbuseIPDB & MITRE ATT&CK mapping',
    summary:
      'Enriched suspicious IPs, domains, and hashes during alert investigation using VirusTotal and AbuseIPDB to validate severity and scope.',
    queryLabel: 'Triage Enrichment Checklist',
    query: `1. Extract IP, domain, hash, and timestamp from alert
2. Verify reputation via VirusTotal & AbuseIPDB
3. Map confirmed behaviour to MITRE ATT&CK & OWASP Top 10
4. Record verdict, severity, and recommended containment`,
    outcomes: [
      'Structured investigation notes covering evidence and response actions',
      'Aligned alert classification with the incident response lifecycle',
    ],
    barHeights: [34, 48, 42, 60, 76, 52, 68, 82, 64, 86],
  },
];

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-enterprise-soc-lab',
    title: 'Enterprise SOC Threat Detection & Incident Investigation Lab',
    category: 'SIEM & Detection',
    date: 'SOC Home Lab',
    summary:
      'Monitored and analysed Windows security events using Splunk SIEM and Sysmon to investigate failed logins, unusual PowerShell execution, and abnormal process behaviour.',
    description:
      'Hands-on Security Operations lab focused on end-to-end alert monitoring, SPL query authoring, severity classification, MITRE ATT&CK mapping, and evidence-backed incident documentation.',
    environment: 'Splunk SIEM · Windows Security Logs · Sysmon',
    image: DEMO_IMAGES.siemLab,
    featured: true,
    source: 'Portfolio',
    tools: ['Splunk SIEM', 'Sysmon', 'Windows Event Logs', 'MITRE ATT&CK', 'SPL'],
    steps: [
      'Monitored and analysed Windows security events using Splunk SIEM and Sysmon.',
      'Investigated suspicious activities, including failed login attempts, unusual PowerShell execution and abnormal process behaviour.',
      'Developed SPL queries to identify potential security threats and investigate alerts.',
      'Classified security events based on severity and mapped relevant findings to the MITRE ATT&CK framework.',
      'Documented investigation findings, evidence and recommended response actions.',
    ],
    findings: [
      'Built repeatable SPL detection queries for failed authentication and suspicious PowerShell activity.',
      'Practiced end-to-end severity classification and structured Tier 1 escalation reporting.',
    ],
    snippetLabel: 'SPL Investigation Pattern',
    snippet: `index=windows sourcetype=WinEventLog:Security EventCode=4625
| stats count as attempts by Account_Name, Source_Network_Address
| where attempts > 5
| sort - attempts`,
  },
  {
    id: 'proj-wireshark-monitoring',
    title: 'Network Traffic Monitoring & Analysis Using Wireshark',
    category: 'Network Analysis',
    date: 'Network Security Lab',
    summary:
      'Captured and analysed network traffic using Wireshark to investigate TCP, UDP, DNS, and HTTP/HTTPS protocols and spot unusual communication patterns.',
    description:
      'Packet-level network investigation project inspecting IP pairs, ports, connection behaviour, and anomalies across core internet protocols with full written documentation.',
    environment: 'Wireshark · TCP/UDP · DNS · HTTP/HTTPS',
    image: DEMO_IMAGES.packetLab,
    source: 'Portfolio',
    tools: ['Wireshark', 'TCP/UDP', 'DNS', 'HTTP/HTTPS', 'IP & Port Analysis'],
    steps: [
      'Captured and analysed network traffic using Wireshark to understand communication patterns.',
      'Investigated TCP, UDP, DNS and HTTP/HTTPS protocols.',
      'Examined source and destination IP addresses, ports and connection behaviour.',
      'Identified unusual communication patterns and documented network investigation findings.',
    ],
    findings: [
      'Mapped baseline vs anomalous host communication across core network protocols.',
      'Produced concise packet-level investigation notes ready for SOC review.',
    ],
    snippetLabel: 'Wireshark Filter Reference',
    snippet: `tcp.flags.syn == 1 and tcp.flags.ack == 0
dns.qry.name or http.request or tls.handshake.type == 1`,
  },
];

export const INITIAL_CERTIFICATIONS: CertificationItem[] = [
  {
    id: 'cert-texial-soc-l1',
    title: 'Texial Certified SOC Analyst',
    subtitle: 'Valid through April 9, 2029 · Examination administered by TEXIAL',
    issuer: 'Texial Institute, Bangalore',
    date: 'April 8, 2026',
    status: 'Completed',
    credentialId: '26TEX04APR067',
    verifyUrl: 'https://www.texial.net/labs/verify',
    pdfUrl: '/assets/aistudio/document_6ea5bc5d.pdf',
    fileType: 'pdf',
    source: 'Portfolio',
  },
  {
    id: 'cert-honeywell-cybersecurity',
    title: 'Honeywell Future Skills Edge Program on Cybersecurity',
    subtitle: '80-hour program in collaboration with AICTE & DTE Karnataka',
    issuer: 'Honeywell Technologies & BharatCares',
    date: 'Nov – Dec 2026',
    status: 'Completed',
    credentialId: '7504d2e3-727a-46bf-b509-5311314b6753',
    pdfUrl: '/assets/aistudio/7504d2e3-727a-46bf-b509-5311314b6753-cybersecurity_87ce864c.pdf',
    fileType: 'pdf',
    source: 'Portfolio',
  },
  {
    id: 'cert-thinkcloudly-soc-bootcamp',
    title: 'Security Operations Centre (SOC) Bootcamp',
    subtitle: 'Certificate of Participation · 5 Hours Training (5 CPE Credits)',
    issuer: 'ThinkCloudly',
    date: 'Dec 23–27, 2026',
    status: 'Completed',
    credentialId: 'TC-122026-M142Z7K-52366',
    pdfUrl: '/assets/aistudio/certificate__1__b330f1db.pdf',
    fileType: 'pdf',
    source: 'Portfolio',
  },
];

export const JOURNEY_MILESTONES: JourneyMilestone[] = [
  {
    id: 'j-bca',
    year: '2022 – 2025',
    title: 'BCA · Bangalore University',
    icon: 'rocket',
    detail:
      'Bachelor of Computer Applications, Bangalore University, Bangalore, India. Built core foundations in computer networks, operating systems, and software fundamentals.',
  },
  {
    id: 'j-mca',
    year: '2025 – 2027',
    title: 'MCA · Bangalore University',
    icon: 'grad',
    detail:
      'Master of Computer Applications, Bangalore University, Bangalore, India. Focusing on cybersecurity, Active Directory fundamentals, OWASP Top 10, and defensive monitoring.',
  },
  {
    id: 'j-cert',
    year: 'Certification',
    title: 'Certified SOC Analyst (L1)',
    icon: 'shield',
    detail:
      'Completed Certified SOC Analyst (L1) at Texial Institute, Bangalore — building hands-on experience with Splunk SIEM, Sysmon, Windows Event Logs, Wireshark, VirusTotal, and AbuseIPDB.',
  },
  {
    id: 'j-goal',
    year: 'Next Step',
    title: 'Security Operations Centre',
    icon: 'trophy',
    detail:
      'Seeking a SOC Analyst L1 opportunity to apply threat identification, alert triage, and incident response skills in a real-world Security Operations Centre.',
  },
];

export const NETWORK_NODES: NetworkNode[] = [
  {
    id: 'bangalore',
    city: 'Bangalore',
    country: 'India',
    lat: 12.9716,
    lon: 77.5946,
    role: 'Primary SOC Lab Hub',
    protocol: 'Splunk / Sysmon · 9997, 8000',
    sampleEvent: 'Monitoring Windows Event Logs, Sysmon & Wireshark packet captures',
    kind: 'hub',
  },
  {
    id: 'singapore',
    city: 'Singapore',
    country: 'Singapore',
    lat: 1.3521,
    lon: 103.8198,
    role: 'APAC Telemetry Relay',
    protocol: 'TLS 1.3 · 443',
    sampleEvent: 'Simulated outbound DNS baseline check',
    kind: 'telemetry',
  },
  {
    id: 'frankfurt',
    city: 'Frankfurt',
    country: 'Germany',
    lat: 50.1109,
    lon: 8.6821,
    role: 'Threat Intel Feed',
    protocol: 'STIX / TAXII · 443',
    sampleEvent: 'IOC lookup via VirusTotal & AbuseIPDB workflows',
    kind: 'telemetry',
  },
  {
    id: 'london',
    city: 'London',
    country: 'United Kingdom',
    lat: 51.5074,
    lon: -0.1278,
    role: 'Brute-Force Alert (Sim)',
    protocol: 'EventCode 4625 · RDP/SSH',
    sampleEvent: 'Simulated repeated failed login attempts flagged in Splunk',
    kind: 'alert',
  },
  {
    id: 'virginia',
    city: 'Ashburn',
    country: 'United States',
    lat: 39.0438,
    lon: -77.4874,
    role: 'Cloud Log Mirror',
    protocol: 'HTTPS · 443',
    sampleEvent: 'Synthetic Windows & Linux event forwarder stream',
    kind: 'telemetry',
  },
  {
    id: 'tokyo',
    city: 'Tokyo',
    country: 'Japan',
    lat: 35.6762,
    lon: 139.6503,
    role: 'Port Scan Probe (Sim)',
    protocol: 'TCP SYN · Multi-port',
    sampleEvent: 'Simulated unusual connection pattern flagged in Wireshark',
    kind: 'alert',
  },
  {
    id: 'dubai',
    city: 'Dubai',
    country: 'UAE',
    lat: 25.2048,
    lon: 55.2708,
    role: 'Edge Firewall Sensor',
    protocol: 'Syslog · 514',
    sampleEvent: 'Perimeter firewall deny event normalized for alert triage',
    kind: 'telemetry',
  },
  {
    id: 'sydney',
    city: 'Sydney',
    country: 'Australia',
    lat: -33.8688,
    lon: 151.2093,
    role: 'Evidence Archive',
    protocol: 'SFTP · 2222',
    sampleEvent: 'Simulated PCAP & investigation evidence backup route',
    kind: 'telemetry',
  },
  {
    id: 'newyork',
    city: 'New York',
    country: 'United States',
    lat: 40.7128,
    lon: -74.006,
    role: 'Phishing Relay (Sim)',
    protocol: 'SMTP · 587',
    sampleEvent: 'Simulated IOC & sender reputation alert',
    kind: 'alert',
  },
  {
    id: 'saopaulo',
    city: 'São Paulo',
    country: 'Brazil',
    lat: -23.5505,
    lon: -46.6333,
    role: 'Remote Endpoint',
    protocol: 'Agent TLS · 1514',
    sampleEvent: 'Endpoint telemetry heartbeat check',
    kind: 'telemetry',
  },
];

export const NETWORK_ARCS: NetworkArc[] = [
  { id: 'a1', from: 'bangalore', to: 'singapore', type: 'telemetry', label: 'APAC Log Stream', speed: 0.25, arcHeight: 0.24 },
  { id: 'a2', from: 'bangalore', to: 'dubai', type: 'telemetry', label: 'Edge Syslog', speed: 0.22, arcHeight: 0.2 },
  { id: 'a3', from: 'dubai', to: 'frankfurt', type: 'telemetry', label: 'Threat Feed', speed: 0.21, arcHeight: 0.28 },
  { id: 'a4', from: 'london', to: 'bangalore', type: 'alert', label: 'Failed Logins (Sim)', speed: 0.34, arcHeight: 0.44 },
  { id: 'a5', from: 'tokyo', to: 'bangalore', type: 'alert', label: 'SYN Port Scan (Sim)', speed: 0.3, arcHeight: 0.36 },
  { id: 'a6', from: 'frankfurt', to: 'virginia', type: 'telemetry', label: 'Cloud Mirror', speed: 0.2, arcHeight: 0.38 },
  { id: 'a7', from: 'newyork', to: 'london', type: 'alert', label: 'SMTP Alert (Sim)', speed: 0.29, arcHeight: 0.28 },
  { id: 'a8', from: 'singapore', to: 'sydney', type: 'telemetry', label: 'PCAP Backup', speed: 0.19, arcHeight: 0.28 },
  { id: 'a9', from: 'virginia', to: 'saopaulo', type: 'telemetry', label: 'Endpoint Heartbeat', speed: 0.22, arcHeight: 0.4 },
  { id: 'a10', from: 'singapore', to: 'tokyo', type: 'telemetry', label: 'DNS Baseline', speed: 0.26, arcHeight: 0.24 },
  { id: 'a11', from: 'frankfurt', to: 'london', type: 'telemetry', label: 'Rule Sync', speed: 0.27, arcHeight: 0.15 },
  { id: 'a12', from: 'dubai', to: 'virginia', type: 'telemetry', label: 'Geo-Enrichment', speed: 0.17, arcHeight: 0.5 },
];
