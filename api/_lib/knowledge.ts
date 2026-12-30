// Centralized, maintainable, verified portfolio knowledge base for Aevion Studio.
// Source of truth: src/companies.ts, src/main.tsx, src/path.ts, src/World.tsx,
// src/reference.ts, src/sound.ts, src/stream.ts, PERFORMANCE.md, README.md, LICENSE.
// NEVER add unverified pricing, timelines, clients, education, or credentials here.

export type Persona = "client" | "recruiter" | "developer" | "explorer";

export type Intent =
  | "about"
  | "founder"
  | "projects"
  | "labs"
  | "technical"
  | "services"
  | "recruitment"
  | "contact"
  | "navigation"
  | "greeting"
  | "off_topic";

export type KnowledgeCategory =
  | "studio"
  | "founder"
  | "project"
  | "lab"
  | "capabilities"
  | "services"
  | "architecture"
  | "contact"
  | "scene"
  | "boundaries";

export interface KnowledgeChunk {
  id: string;
  category: KnowledgeCategory;
  title: string;
  status?: "completed" | "map-featured" | "upcoming" | "classified" | "reference";
  keywords: string[];
  sceneIds?: number[];
  personas?: Persona[];
  projectIndex?: number;
  url?: string;
  content: string;
}

export const STUDIO_CONTACT = {
  founder: "Sai Vinoth",
  studio: "Aevion Studio",
  phoneDisplay: "+91 7604904217",
  phoneHref: "tel:+917604904217",
  whatsappHref: "https://wa.me/917604904217",
  email: "saivinothdeveloper@gmail.com",
  emailHref: "mailto:saivinothdeveloper@gmail.com",
  website: "https://www.aevionstudio.in/",
  github: "https://github.com/SaiVinoth17",
} as const;

export const SCENE_CATALOG: Record<
  number,
  { id: number; name: string; shortLabel: string; summary: string; suggestions: string[] }
> = {
  0: {
    id: 0,
    name: "Opening Frost Gate",
    shortLabel: "Opening Frost",
    summary:
      "The frosted glass opening screen where visitors draw an orbit (or tap 'Draw an Orbit') to enter the six-scene WebGL journey.",
    suggestions: [
      "What is Aevion Studio?",
      "Who built this experience?",
      "Take me to the city map",
    ],
  },
  1: {
    id: 1,
    name: "Garden & Sculpted Hands",
    shortLabel: "Garden Scene",
    summary:
      "Chapter 1 introduces the narrative ('You believed good design would make websites successful.') with sculpted animated hands, flower fields, god-rays, and an interactive tap-and-hold transition.",
    suggestions: [
      "How was this 3D website developed?",
      "What does this scene represent?",
      "Show me your best projects",
    ],
  },
  2: {
    id: 2,
    name: "Glass & Refraction",
    shortLabel: "Glass Refraction",
    summary:
      "Chapter 2 ('That's superficial.') showcases real-time refractive glass geometry, post-processing blur pyramids, and animated camera choreography.",
    suggestions: [
      "Explain the WebGL effects here",
      "What AI projects have you built?",
      "Can you build a website for my business?",
    ],
  },
  3: {
    id: 3,
    name: "Tunnel & Vault",
    shortLabel: "Tunnel & Vault",
    summary:
      "Chapter 3 ('You see the design. You expect the experience. But someone must use it.') transitions through a Draco-compressed 3D tunnel with animated banknotes, embers, and interactive audio cues.",
    suggestions: [
      "How do you optimize 3D performance?",
      "Show me your technical expertise",
      "Take me to the Aevion World map",
    ],
  },
  4: {
    id: 4,
    name: "Aerial Approach",
    shortLabel: "Aerial Approach",
    summary:
      "Chapter 4 ('Introducing... Aevion.') flies above clouds and origami forms toward the interactive city, progressively streaming the high-resolution city atlas ahead of arrival.",
    suggestions: [
      "What is Aevion Labs?",
      "How is progressive loading handled?",
      "How can I collaborate with Sai?",
    ],
  },
  5: {
    id: 5,
    name: "AEVION WORLD City Map",
    shortLabel: "Aevion World Map",
    summary:
      "Chapter 5 is the interactive 3D city map with pan/zoom controls, joystick navigation, 9 shipped project buildings, and the purple Aevion Labs district with 5 upcoming concepts.",
    suggestions: [
      "Show me your best projects",
      "Tell me about Aevion Labs",
      "Open ASTRA DEFENSE",
    ],
  },
};

export const PROJECT_ALLOWLIST: Array<{ index: number; name: string; isLab: boolean }> = [
  { index: 0, name: "Aevion Studio", isLab: false },
  { index: 1, name: "House of Petalss", isLab: false },
  { index: 2, name: "ParkAndWash", isLab: false },
  { index: 3, name: "TREE CAFEE", isLab: false },
  { index: 4, name: "Nilgiris Explorers", isLab: false },
  { index: 5, name: "MistWings Holidays", isLab: false },
  { index: 6, name: "ASTRA DEFENSE", isLab: false },
  { index: 7, name: "LeadForge OS", isLab: false },
  { index: 8, name: "Aevion Terrarium", isLab: false },
  { index: 9, name: "OOTY OS", isLab: true },
  { index: 10, name: "AEVION NEXUS", isLab: true },
  { index: 11, name: "ASTRA ORBIT", isLab: true },
  { index: 12, name: "AEVION GENESIS", isLab: true },
  { index: 13, name: "PROJECT UNKNOWN", isLab: true },
];

export const KNOWLEDGE_CHUNKS: KnowledgeChunk[] = [
  {
    id: "studio-identity",
    category: "studio",
    title: "Aevion Studio Identity & Philosophy",
    status: "reference",
    keywords: [
      "aevion", "studio", "about", "what", "who", "vision", "philosophy", "mission",
      "nilgiris", "ooty", "india", "agency", "company", "brand", "overview",
      "design", "experience", "story", "narrative", "website", "intro",
    ],
    sceneIds: [0, 1, 2, 3, 4, 5],
    personas: ["client", "recruiter", "developer", "explorer"],
    url: "https://www.aevionstudio.in/",
    content:
      "Aevion Studio is an independent technology studio based in the Nilgiri Hills (Ooty), India, building custom software, applied AI systems, and immersive 3D/WebGL websites. Its philosophy is expressed directly in the portfolio narrative: good design alone is superficial — real craft pairs cinematic experience with software someone genuinely uses.",
  },
  {
    id: "founder-profile",
    category: "founder",
    title: "Founder — Sai Vinoth",
    status: "reference",
    keywords: [
      "founder", "sai", "vinoth", "rio", "saivinoth", "saivinoth17", "creator",
      "built", "owner", "author", "developer", "engineer", "background", "bio",
      "person", "behind", "who made", "who built", "copyright", "resume", "cv",
    ],
    sceneIds: [0, 5],
    personas: ["recruiter", "client", "developer", "explorer"],
    url: STUDIO_CONTACT.github,
    content:
      `Aevion Studio is founded by ${STUDIO_CONTACT.founder} (GitHub: ${STUDIO_CONTACT.github}), based in the Nilgiri Hills (Ooty), India. Verified public work spans full-stack web apps (React, Next.js, TypeScript), applied AI tooling (Python, OpenStreetMap, desktop agent concepts), and real-time 3D/WebGL experiences (Three.js, GLSL shaders, GSAP, Lenis). Specific degrees, past employers, certifications, and years of experience are not listed in this portfolio — direct recruitment or background questions to ${STUDIO_CONTACT.email} or ${STUDIO_CONTACT.phoneDisplay}.`,
  },
  {
    id: "project-aevion-studio",
    category: "project",
    title: "Aevion Studio Portfolio (This Website)",
    status: "completed",
    projectIndex: 0,
    keywords: [
      "aevion studio", "aevion world", "portfolio", "this site", "this website",
      "this experience", "three.js", "webgl", "gsap", "lenis", "react", "typescript",
      "best project", "flagship", "showcase",
    ],
    sceneIds: [0, 5],
    personas: ["client", "recruiter", "developer", "explorer"],
    url: STUDIO_CONTACT.website,
    content:
      `Completed flagship project: Aevion Studio (${STUDIO_CONTACT.website}) — ${STUDIO_CONTACT.founder}'s independent technology studio portfolio featuring six connected WebGL/Three.js scenes, custom GLSL shaders, Draco/KTX2 asset streaming, adaptive DPR quality scaling, procedural sound design, and an interactive 3D project city. Built with TypeScript, React 19, Vite, Three.js, GSAP, and Lenis.`,
  },
  {
    id: "project-house-of-petalss",
    category: "project",
    title: "House of Petalss",
    status: "completed",
    projectIndex: 1,
    keywords: [
      "house of petalss", "petalss", "petals", "florist", "flower", "bouquet",
      "wedding", "whatsapp", "ecommerce", "storefront", "shop", "ooty", "retail",
      "next.js", "tailwind", "framer motion", "business website", "client",
    ],
    sceneIds: [5],
    personas: ["client", "recruiter", "explorer"],
    url: "https://houseofpetalssooty.com/",
    content:
      "Completed project: House of Petalss (https://houseofpetalssooty.com/) — an Ooty florist's storefront where visitors browse bouquets by occasion, plan wedding flowers, and order through WhatsApp. Stack: Next.js, React, TypeScript, Tailwind CSS, and Framer Motion.",
  },
  {
    id: "project-parkandwash",
    category: "project",
    title: "ParkAndWash",
    status: "completed",
    projectIndex: 2,
    keywords: [
      "parkandwash", "park and wash", "parking", "car care", "car wash", "tariff",
      "booking", "pass", "charring cross", "ooty", "local business", "vite", "motion",
      "service website", "web app",
    ],
    sceneIds: [5],
    personas: ["client", "recruiter", "explorer"],
    url: "https://parkandwash.in/",
    content:
      "Completed project: ParkAndWash (https://parkandwash.in/) — a guide to parking and car care in Ooty where drivers compare tariffs, book parking near Charring Cross, and access their pass. Stack: React, TypeScript, Vite, Tailwind CSS, and Motion.",
  },
  {
    id: "project-tree-cafee",
    category: "project",
    title: "TREE CAFEE",
    status: "map-featured",
    projectIndex: 3,
    keywords: ["tree cafee", "tree cafe", "cafe", "coffee", "restaurant", "hospitality"],
    sceneIds: [5],
    personas: ["client", "explorer"],
    content:
      `Featured map project: TREE CAFEE — appears as a building on the Aevion World city map. Detailed description, live URL, and stack notes are not currently published in the portfolio repository; visitors can contact ${STUDIO_CONTACT.email} or ${STUDIO_CONTACT.phoneDisplay} for details.`,
  },
  {
    id: "project-nilgiris-explorers",
    category: "project",
    title: "Nilgiris Explorers",
    status: "completed",
    projectIndex: 4,
    keywords: [
      "nilgiris explorers", "nilgiris", "explorers", "travel", "tour", "package",
      "cab", "taxi", "ooty", "tourism", "booking", "next.js", "gsap", "tailwind",
    ],
    sceneIds: [5],
    personas: ["client", "recruiter", "explorer"],
    url: "https://nilgirisexplorers.com/",
    content:
      "Completed project: Nilgiris Explorers (https://nilgirisexplorers.com/) — a travel platform for exploring the Nilgiri Hills, comparing tour packages, and booking cabs around Ooty. Stack: Next.js, React, TypeScript, GSAP, and Tailwind CSS.",
  },
  {
    id: "project-mistwings-holidays",
    category: "project",
    title: "MistWings Holidays",
    status: "completed",
    projectIndex: 5,
    keywords: [
      "mistwings", "mist wings", "holidays", "itinerary", "itineraries", "travel",
      "taxi", "map", "leaflet", "framer motion", "tourism", "ooty", "nilgiris",
    ],
    sceneIds: [5],
    personas: ["client", "recruiter", "explorer"],
    url: "https://ootymistwings.com/",
    content:
      "Completed project: MistWings Holidays (https://ootymistwings.com/) — a travel site for discovering Nilgiris itineraries, exploring holiday packages, and arranging taxi trips with a local team. Stack: Next.js, React, TypeScript, Leaflet, and Framer Motion.",
  },
  {
    id: "project-astra-defense",
    category: "project",
    title: "ASTRA DEFENSE",
    status: "completed",
    projectIndex: 6,
    keywords: [
      "astra defense", "astra", "asteroid", "planetary defense", "space", "orbital",
      "data", "dashboard", "classification", "python", "ai", "ml", "machine learning",
      "recharts", "three.js", "gsap", "open source", "github", "best project", "science",
    ],
    sceneIds: [5],
    personas: ["recruiter", "developer", "client", "explorer"],
    url: "https://github.com/SaiVinoth17/ASTRA-DEFENSE",
    content:
      "Completed open-source project: ASTRA DEFENSE (https://github.com/SaiVinoth17/ASTRA-DEFENSE) — an educational planetary defense dashboard using orbital data to classify potentially hazardous asteroids and estimate their diameters. Stack: Python, React, Three.js, GSAP, and Recharts.",
  },
  {
    id: "project-leadforge-os",
    category: "project",
    title: "LeadForge OS",
    status: "completed",
    projectIndex: 7,
    keywords: [
      "leadforge", "lead forge", "leadforge os", "leadforgeai", "ai", "automation",
      "outreach", "freelancer", "agency", "command center", "openstreetmap", "osm",
      "python", "react", "three.js", "open source", "github", "crm", "b2b", "ml",
    ],
    sceneIds: [5],
    personas: ["client", "recruiter", "developer", "explorer"],
    url: "https://github.com/SaiVinoth17/LeadForgeAI",
    content:
      "Completed open-source project: LeadForge OS (https://github.com/SaiVinoth17/LeadForgeAI) — a command center for freelancers and agencies to discover businesses, review their web presence, and prepare personalized outreach. Stack: Python, OpenStreetMap, React, and Three.js.",
  },
  {
    id: "project-aevion-terrarium",
    category: "project",
    title: "Aevion Terrarium",
    status: "map-featured",
    projectIndex: 8,
    keywords: ["terrarium", "aevion terrarium", "experimental", "3d"],
    sceneIds: [5],
    personas: ["explorer"],
    content:
      `Featured map project: Aevion Terrarium — appears on the Aevion World city map. Full details and links are not currently published in the repository; contact ${STUDIO_CONTACT.email} or ${STUDIO_CONTACT.phoneDisplay} to inquire.`,
  },
  {
    id: "lab-ooty-os",
    category: "lab",
    title: "OOTY OS (Aevion Labs Concept)",
    status: "upcoming",
    projectIndex: 9,
    keywords: [
      "ooty os", "digital twin", "nilgiris", "elevation", "terrain", "3d map",
      "labs", "upcoming", "concept", "future", "roadmap",
    ],
    sceneIds: [4, 5],
    personas: ["explorer", "client", "developer"],
    content:
      "Upcoming Aevion Labs concept (not yet shipped): OOTY OS — an interactive 3D digital twin of the Nilgiris planned to let visitors explore ridge lines down to individual roads and trace routes with elevation changes.",
  },
  {
    id: "lab-aevion-nexus",
    category: "lab",
    title: "AEVION NEXUS (Aevion Labs Concept)",
    status: "upcoming",
    projectIndex: 10,
    keywords: [
      "aevion nexus", "nexus", "autonomous", "agent", "desktop assistant", "ai",
      "automation", "workflow", "labs", "upcoming", "concept", "future",
    ],
    sceneIds: [4, 5],
    personas: ["client", "recruiter", "developer", "explorer"],
    content:
      "Upcoming Aevion Labs concept (not yet shipped): AEVION NEXUS — an autonomous AI desktop assistant planned to turn a single request into multi-step tasks across desktop apps, running approved steps with a clear change record.",
  },
  {
    id: "lab-astra-orbit",
    category: "lab",
    title: "ASTRA ORBIT (Aevion Labs Concept)",
    status: "upcoming",
    projectIndex: 11,
    keywords: [
      "astra orbit", "orbit", "orbital mechanics", "solar system", "simulator",
      "physics", "space", "labs", "upcoming", "concept",
    ],
    sceneIds: [4, 5],
    personas: ["explorer", "developer"],
    content:
      "Upcoming Aevion Labs concept (not yet shipped): ASTRA ORBIT — an interactive orbital mechanics and solar system simulator planned to let users move through time, adjust velocity/direction, and compare resulting orbits.",
  },
  {
    id: "lab-aevion-genesis",
    category: "lab",
    title: "AEVION GENESIS (Aevion Labs Concept)",
    status: "upcoming",
    projectIndex: 12,
    keywords: [
      "aevion genesis", "genesis", "procedural", "world building", "terrain",
      "seed", "vegetation", "engine", "3d", "labs", "upcoming", "concept",
    ],
    sceneIds: [4, 5],
    personas: ["developer", "explorer"],
    content:
      "Upcoming Aevion Labs concept (not yet shipped): AEVION GENESIS — a procedural 3D world-building engine planned to generate reproducible terrain from a seed with adjustable rules for mountains, coastlines, and vegetation.",
  },
  {
    id: "lab-project-unknown",
    category: "lab",
    title: "PROJECT UNKNOWN (Aevion Labs Concept)",
    status: "classified",
    projectIndex: 13,
    keywords: ["project unknown", "unknown", "classified", "secret", "labs", "mystery"],
    sceneIds: [5],
    personas: ["explorer"],
    content:
      "Classified Aevion Labs concept: PROJECT UNKNOWN — the building appears on the Aevion World map, and no capabilities have been disclosed publicly.",
  },
  {
    id: "architecture-3d-engine",
    category: "architecture",
    title: "How This 3D Website Was Built",
    status: "reference",
    keywords: [
      "how", "built", "developed", "architecture", "3d", "webgl", "three.js", "shader",
      "glsl", "draco", "ktx2", "basis", "progressive", "loading", "performance",
      "fps", "dpr", "adaptive", "quality", "animation", "gsap", "lenis", "scroll",
      "audio", "sound", "webaudio", "accessibility", "reduced motion", "fallback",
      "vite", "vercel", "react", "nvidia", "ai", "optimization", "pipeline",
    ],
    sceneIds: [0, 1, 2, 3, 4, 5],
    personas: ["developer", "recruiter", "client"],
    content:
      "High-level architecture of Aevion World: Built with React 19, TypeScript, Vite, Three.js, GSAP ScrollTrigger, and Lenis. Six connected WebGL2 scenes share a continuous scroll-progress curve with two mandatory tap-and-hold gates. Rendering combines custom GLSL shaders (frost, garden, hand lighting atlas, refraction, composite bloom/blur pyramid, tunnel, clouds, particles), progressive tier-based asset streaming (Draco-compressed GLBs + KTX2/Basis ETC1S texture atlases decoded via local Web Workers), a one-texture-per-frame idle upload queue, adaptive DPR scaling (1×, 0.82×, 0.66×), Web Audio API ambient/SFX mixing (14 local clips unlocked on gesture), and a semantic reader fallback when WebGL2 is unavailable or prefers-reduced-motion is enabled. Aevion AI is lazy-loaded and connects to NVIDIA NIM through a server-side Vercel Node.js function using lightweight RAG.",
  },
  {
    id: "architecture-performance",
    category: "architecture",
    title: "Verified Local Performance Audit Highlights",
    status: "reference",
    keywords: [
      "performance", "benchmark", "metrics", "memory", "vram", "bundle", "size",
      "compression", "ao", "atlas", "psnr", "tunnel", "draco", "speed", "load time",
      "mobile", "optimization",
    ],
    sceneIds: [1, 2, 3, 4],
    personas: ["developer", "recruiter"],
    content:
      "From the repository's PERFORMANCE.md local Chrome/Windows audit (not universal real-world device guarantees): progressive deferral reduced first-scene transfer from ~9.35 MB to ~1.25 MB (and median first-draw from 1,427 ms to 582 ms on the test machine), four 1024² ambient occlusion maps were packed into a single 512-tile KTX2 atlas (~68.7 KB, ~0.5 MiB estimated VRAM vs ~21.3 MiB uncompressed), the tunnel mesh was Draco-compressed (296 vertices / 888 indices preserved), and adaptive quality drops resolution/blur under sustained slow frames. Physical low-end phone throughput has not yet been benchmarked.",
  },
  {
    id: "capabilities-stack",
    category: "capabilities",
    title: "Technical Expertise & Verified Stack",
    status: "reference",
    keywords: [
      "skills", "expertise", "stack", "tech", "technologies", "languages", "frameworks",
      "capabilities", "tools", "frontend", "backend", "ai", "ml", "python", "react",
      "next.js", "typescript", "three.js", "webgl", "glsl", "gsap", "tailwind",
      "framer motion", "leaflet", "recharts", "openstreetmap", "hire", "recruit",
    ],
    sceneIds: [0, 1, 2, 3, 4, 5],
    personas: ["recruiter", "developer", "client"],
    content:
      "Verified technologies demonstrated across shipped Aevion Studio projects: Languages (TypeScript, JavaScript, Python, GLSL), Frontend & UI (React 19, Next.js, Vite, Tailwind CSS, GSAP, Framer Motion / Motion, Lenis), 3D & Graphics (Three.js, WebGL2, custom fragment/vertex shaders, Draco & KTX2/Basis asset pipelines), Data & Maps (OpenStreetMap, Leaflet, Recharts), Applied AI & Automation (NVIDIA NIM integration, RAG pipelines, intent/safety routing, Python automation tooling), Audio (Web Audio API), Hosting (Vercel Node.js serverless functions & static builds).",
  },
  {
    id: "services-collaboration",
    category: "services",
    title: "Services & Collaboration Opportunities",
    status: "reference",
    keywords: [
      "services", "build", "website", "app", "software", "ai", "custom", "hire",
      "collaborate", "collaboration", "project", "business", "storefront", "ecommerce", "booking",
      "travel", "3d website", "interactive", "freelance", "work together", "enquiry",
      "inquiry", "quote", "client", "start a collaboration", "start a project",
    ],
    sceneIds: [0, 5],
    personas: ["client"],
    url: STUDIO_CONTACT.emailHref,
    content:
      `Aevion Studio collaborates with businesses, founders, and teams on: (1) custom web applications and storefronts (examples: House of Petalss, ParkAndWash, Nilgiris Explorers, MistWings Holidays), (2) immersive 3D/WebGL interactive websites and brand experiences (example: Aevion World), and (3) applied AI systems, dashboards, and automation tools (examples: LeadForge OS, ASTRA DEFENSE, Aevion AI). For project scope, freelance services, hiring, or collaboration, contact ${STUDIO_CONTACT.founder} via Call (${STUDIO_CONTACT.phoneDisplay}), WhatsApp (${STUDIO_CONTACT.whatsappHref}), or Email (${STUDIO_CONTACT.email}).`,
  },
  {
    id: "contact-channels",
    category: "contact",
    title: "Official Contact & Social Links",
    status: "reference",
    keywords: [
      "contact", "email", "reach", "talk", "call", "phone", "number", "whatsapp",
      "social", "github", "linkedin", "twitter", "instagram", "x", "address",
      "location", "hire", "collaborate", "message", "get in touch", "ooty", "nilgiris",
    ],
    sceneIds: [0, 5],
    personas: ["client", "recruiter", "developer", "explorer"],
    url: STUDIO_CONTACT.emailHref,
    content:
      `Official verified contact details (single source of truth): Founder ${STUDIO_CONTACT.founder}, Studio ${STUDIO_CONTACT.studio}, Phone ${STUDIO_CONTACT.phoneDisplay} (${STUDIO_CONTACT.phoneHref}), WhatsApp ${STUDIO_CONTACT.whatsappHref}, Email ${STUDIO_CONTACT.email} (${STUDIO_CONTACT.emailHref}), Website ${STUDIO_CONTACT.website}, GitHub ${STUDIO_CONTACT.github} (ASTRA-DEFENSE, LeadForgeAI). Location: Nilgiri Hills (Ooty), India. No street address, LinkedIn, Instagram, or X/Twitter handle is stored in this repository.`,
  },
  {
    id: "boundaries-unavailable",
    category: "boundaries",
    title: "Pricing, Timelines & Unverified Details Policy",
    status: "reference",
    keywords: [
      "price", "pricing", "cost", "budget", "rate", "hourly", "quote", "how much",
      "fee", "inr", "usd", "dollar", "rupee", "timeline", "deadline", "how long",
      "duration", "weeks", "months", "delivery", "guarantee", "sla", "warranty",
      "degree", "university", "college", "education", "award", "certification",
      "revenue", "testimonial", "review", "rating", "years of experience", "salary",
      "address", "linkedin", "instagram", "twitter",
    ],
    personas: ["client", "recruiter", "explorer"],
    content:
      `Boundary rule: This portfolio does not publish fixed pricing, hourly rates, delivery timelines, SLA guarantees, revenue figures, client testimonials, awards, formal education degrees, certifications, salary expectations, street address, LinkedIn/Instagram/X URLs, or unlisted clients. Always acknowledge clearly when specific information is not available and invite the visitor to contact ${STUDIO_CONTACT.founder} directly at ${STUDIO_CONTACT.email} or ${STUDIO_CONTACT.phoneDisplay}.`,
  },
];

export const PROJECTS_SUMMARY_COMPACT =
  "Shipped/Live: Aevion Studio, House of Petalss, ParkAndWash, Nilgiris Explorers, MistWings Holidays, ASTRA DEFENSE (open source), LeadForge OS (open source). Map-featured (details on request): TREE CAFEE, Aevion Terrarium. Upcoming Aevion Labs concepts: OOTY OS, AEVION NEXUS, ASTRA ORBIT, AEVION GENESIS, PROJECT UNKNOWN (classified).";
