export type Project = {
  slug: string;
  name: string;
  category: string;
  intro: string;
  stack: readonly string[];
  live: string | null;
  description: string;
  img: string;
  source: string;
};
export const studio = {
  name: "Aevion Studio",
  mark: "/aevion/mark.png",
  email: "hello@aevionstudio.in",
  founder: "Sai Rio",
  role: "Founder & lead engineer",
  location: "The Nilgiri Hills, India",
  bio: "Sai Rio leads architecture, interface design, software engineering and applied AI at Aevion Studio. The independent studio pairs hands-on engineering with creative technology, from early product definition through deployment.",
  description:
    "Independent technology studio for applied AI, full-stack software and immersive web experiences.",
  links: [
    ["WhatsApp", "https://wa.me/917604904217"],
    ["Founder GitHub", "https://github.com/SaiVinoth17"],
    ["Project brief", "https://www.aevionstudio.in/contact"],
    ["Privacy", "https://www.aevionstudio.in/privacy"],
    ["Terms", "https://www.aevionstudio.in/terms"],
  ],
  capabilities: [
    [
      "AI Systems",
      "Agent workflows, retrieval-augmented generation, streaming inference, structured tool calling and evaluation.",
    ],
    [
      "Software Engineering",
      "TypeScript, Next.js, Node.js, PostgreSQL and edge infrastructure for full-stack products and APIs.",
    ],
    [
      "Immersive Web",
      "Three.js, OGL, GLSL, GSAP and Lenis for real-time graphics and interactive experiences.",
    ],
    [
      "Product Engineering",
      "MVPs, SaaS platforms, internal tools, design systems and billing.",
    ],
    [
      "Real-Time Systems",
      "WebSockets, collaborative state and live telemetry.",
    ],
    [
      "Systems Hardening",
      "Schema validation, role-based access, authenticated sessions and database row-level security.",
    ],
  ],
  milestones: [
    "Early frontend and creative technology work (2022–23)",
    "Full-stack platforms and retrieval systems (2023–24)",
    "Founding of Aevion Studio (2024 onward)",
    "Nilgiris Explorers and geospatial work",
    "Ooty Mistwings hospitality specification",
    "House of Petalss storefront",
    "Motion OS, AI Synapse and the WebGL lab",
  ],
  process:
    "Discovery and architecture, design foundations, implementation, verification, and production handoff.",
} as const;
export const projects: readonly Project[] = [
  {
    slug: "nilgiris-explorers",
    name: "Nilgiris Explorers",
    category: "Travel & geospatial discovery",
    intro:
      "Travel discovery for the Nilgiri Hills. The studio case study describes terrain visualization, waypoint geometry and offline trail caching. The public site currently presents tours and cab bookings.",
    stack: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "GSAP",
      "Supabase",
      "Mapbox GL",
      "Tailwind CSS",
    ],
    live: "https://nilgirisexplorers.com/",
    description: "Mountain landscape",
    img: "/aevion/case-0.webp",
    source: "https://www.aevionstudio.in/projects/nilgiris-explorers",
  },
  {
    slug: "ooty-mistwings",
    name: "Ooty Mistwings",
    category: "Hospitality & WebGL",
    intro:
      "An active architecture specification for a resort booking experience. The design brings together scroll-driven motion, atmospheric audio and direct reservations.",
    stack: [
      "Next.js 16",
      "GSAP 3",
      "Tailwind CSS",
      "Three.js",
      "Web Audio API",
    ],
    live: null,
    description: "Mountain valley",
    img: "/aevion/case-1.webp",
    source: "https://www.aevionstudio.in/projects/ooty-mistwings",
  },
  {
    slug: "aevion-studio-os",
    name: "Aevion Studio OS",
    category: "Interactive Web OS",
    intro:
      "The studio’s experimental browser-based operating system combines a developer terminal, WebGL experiments, animated interfaces and a streaming AI assistant.",
    stack: [
      "Next.js 16",
      "Groq SDK",
      "React 19",
      "Three.js",
      "GSAP 3",
      "Tailwind CSS v4",
    ],
    live: "https://www.aevionstudio.in/",
    description: "Code on a screen",
    img: "/aevion/case-3.webp",
    source: "https://www.aevionstudio.in/projects/aevion-studio-os",
  },
  {
    slug: "house-of-petalss",
    name: "House of Petalss",
    category: "Florist storefront",
    intro:
      "An Ooty florist storefront for exploring bouquet arrangements, browsing by occasion and sending direct order or event inquiries through WhatsApp.",
    stack: [
      "Next.js",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "Framer Motion",
    ],
    live: "https://houseofpetalssooty.com/",
    description: "Floral arrangement",
    img: "/aevion/case-2.webp",
    source: "https://www.aevionstudio.in/projects/house-of-petalss",
  },
];
export const email = studio.email;
export const sections = ["Intro", "Selected work", "Studio", "Contact"];
export const featured = projects.slice(0, 3);
export const worldTitles = [
  "Intro",
  ...featured.map((p) => p.name),
  "Studio",
  "Contact",
];

export const sourceDirectory = [
  {
    url: "https://www.aevionstudio.in/about",
    title: "About & Leadership Dossier",
  },
  {
    url: "https://www.aevionstudio.in/accessibility",
    title: "Accessibility Statement",
  },
  {
    url: "https://www.aevionstudio.in/ai",
    title: "AI Systems Engineering & Autonomous Architectures",
  },
  {
    url: "https://www.aevionstudio.in/blog",
    title: "Aevion Journal · Engineering, Systems & Craft",
  },
  {
    url: "https://www.aevionstudio.in/capabilities",
    title: "Engineering Capabilities & Systems Matrix",
  },
  {
    url: "https://www.aevionstudio.in/contact",
    title: "Initiate Project Brief & Engineering Inquiries",
  },
  {
    url: "https://www.aevionstudio.in/lab",
    title: "Aevion Lab · Interactive WebGL & Computational R&D",
  },
  {
    url: "https://www.aevionstudio.in/lab/ballpit",
    title: "Ballpit Matter Simulation · Aevion Lab R&D",
  },
  {
    url: "https://www.aevionstudio.in/lab/click-spark",
    title: "Click Spark Particle Engine · Aevion Lab R&D",
  },
  {
    url: "https://www.aevionstudio.in/lab/drift-wall",
    title: "Drift Wall Typography · Aevion Lab R&D",
  },
  {
    url: "https://www.aevionstudio.in/lab/macbook-neo",
    title: "MacBook Neo 3D · Aevion Lab R&D",
  },
  {
    url: "https://www.aevionstudio.in/lab/molten-metal",
    title: "Molten Metal Shader · Aevion Lab R&D",
  },
  {
    url: "https://www.aevionstudio.in/lab/ripple-distortion",
    title: "Ripple Distortion Refraction · Aevion Lab R&D",
  },
  {
    url: "https://www.aevionstudio.in/lab/scroll-morph",
    title: "Scroll Morph Kinetic Engine · Aevion Lab R&D",
  },
  {
    url: "https://www.aevionstudio.in/lab/threejs-master",
    title:
      "Three.js Master · Complete 588 Examples & 3D Suite · Aevion Lab R&D",
  },
  {
    url: "https://www.aevionstudio.in/open-source",
    title: "Open Source Repositories & Engineering Public R&D",
  },
  {
    url: "https://www.aevionstudio.in/privacy",
    title: "Privacy Policy",
  },
  {
    url: "https://www.aevionstudio.in/process",
    title: "Engineering Process & Production SLA Blueprint",
  },
  {
    url: "https://www.aevionstudio.in/products",
    title: "Studio Products & Operating Systems",
  },
  {
    url: "https://www.aevionstudio.in/projects",
    title: "Selected Systems & Architecture Projects",
  },
  {
    url: "https://www.aevionstudio.in/resume",
    title: "Engineering Leadership Dossier & Technical CV",
  },
  {
    url: "https://www.aevionstudio.in/services",
    title: "Core Studio Engineering Services",
  },
  {
    url: "https://www.aevionstudio.in/status",
    title: "Edge Infrastructure Health & Operational Status",
  },
  {
    url: "https://www.aevionstudio.in/studio",
    title: "Studio Culture, Ethos & Craft Philosophy",
  },
  {
    url: "https://www.aevionstudio.in/tech-stack",
    title: "Technology Stack, Runtimes & Engineering Architecture",
  },
  {
    url: "https://www.aevionstudio.in/technology",
    title: "Technology Stack, Runtimes & Engineering Architecture",
  },
  {
    url: "https://www.aevionstudio.in/terms",
    title: "Terms of Service",
  },
] as const;
