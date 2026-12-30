export type Project = {
  name: string;
  // Roof anchors in the 1800 × 900 city reference, measured from the top left.
  roof: [number, number];
  description?: string;
  tools?: string[];
  screenshot?: string;
  live?: string;
  source?: string;
};

export const CONTACT = {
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

export const contact = CONTACT.emailHref;

export const projects: Project[] = [
  {
    name: "Aevion Studio",
    roof: [898, 445],
    description: "Sai Vinoth’s independent technology studio in the Nilgiri Hills builds software, applied AI systems and immersive websites.",
    tools: ["TypeScript", "React", "Three.js", "GSAP", "Lenis"],
    screenshot: "studio",
    live: "https://www.aevionstudio.in/",
  },
  {
    name: "House of Petalss",
    roof: [977, 137],
    description: "An Ooty florist’s storefront where visitors browse bouquets by occasion, plan wedding flowers and order through WhatsApp.",
    tools: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Framer Motion"],
    screenshot: "flowers",
    live: "https://houseofpetalssooty.com/",
  },
  {
    name: "ParkAndWash",
    roof: [437, 235],
    description: "A guide to parking and car care in Ooty. Drivers can compare tariffs, book parking near Charring Cross and access their pass.",
    tools: ["React", "TypeScript", "Vite", "Tailwind CSS", "Motion"],
    screenshot: "park",
    live: "https://parkandwash.in/",
  },
  { name: "TREE CAFEE", roof: [586, 207] },
  {
    name: "Nilgiris Explorers",
    roof: [320, 551],
    description: "A travel platform for exploring the Nilgiri Hills, comparing tour packages and booking cabs around Ooty.",
    tools: ["Next.js", "React", "TypeScript", "GSAP", "Tailwind CSS"],
    screenshot: "nilgiris",
    live: "https://nilgirisexplorers.com/",
  },
  {
    name: "MistWings Holidays",
    roof: [1488, 412],
    description: "A travel site for discovering Nilgiris itineraries, exploring holiday packages and arranging taxi trips with a local team.",
    tools: ["Next.js", "React", "TypeScript", "Leaflet", "Framer Motion"],
    screenshot: "mist",
    live: "https://ootymistwings.com/",
  },
  {
    name: "ASTRA DEFENSE",
    roof: [1309, 512],
    description: "An educational planetary defense dashboard that uses orbital data to classify potentially hazardous asteroids and estimate their diameters.",
    tools: ["Python", "React", "Three.js", "GSAP", "Recharts"],
    screenshot: "astra",
    source: "https://github.com/SaiVinoth17/ASTRA-DEFENSE",
  },
  {
    name: "LeadForge OS",
    roof: [732, 550],
    description: "A command center for freelancers and agencies to discover businesses, review their web presence and prepare personalized outreach.",
    tools: ["Python", "OpenStreetMap", "React", "Three.js"],
    screenshot: "lead",
    source: "https://github.com/SaiVinoth17/LeadForgeAI",
  },
  { name: "Aevion Terrarium", roof: [986, 341] },
];

type Concept = Pick<Project, "name" | "roof"> & {
  concept: string;
  question: string;
  plans: string[];
};

export const labs: Concept[] = [
  {
    name: "OOTY OS",
    roof: [1312, 287],
    concept: "An interactive digital twin of the Nilgiris.",
    question: "What lies beyond the bend when the mist rolls in?",
    plans: [
      "Explore the hills in 3D, from ridge lines down to individual roads.",
      "Trace a route and inspect the changes in elevation along the way.",
    ],
  },
  {
    name: "AEVION NEXUS",
    roof: [1134, 242],
    concept: "An autonomous AI desktop assistant.",
    question: "What could happen between a single instruction and your next keystroke?",
    plans: [
      "Turn a request into a sequence of tasks across desktop apps.",
      "Run approved steps and show a record of what changed.",
    ],
  },
  {
    name: "ASTRA ORBIT",
    roof: [1220, 351],
    concept: "An interactive orbital mechanics and solar system simulator.",
    question: "How far could a tiny change in velocity take you?",
    plans: [
      "Move through a solar system model and follow a body through time.",
      "Change its speed or direction and compare the resulting orbits.",
    ],
  },
  {
    name: "AEVION GENESIS",
    roof: [1091, 453],
    concept: "A procedural 3D world-building engine.",
    question: "How many landscapes could be hidden inside one seed?",
    plans: [
      "Generate terrain from a seed and return to the same world later.",
      "Shape mountains, coastlines and vegetation with adjustable rules.",
    ],
  },
  {
    name: "PROJECT UNKNOWN",
    roof: [1182, 414],
    concept: "A classified experimental project.",
    question: "The building is on the map. What happens inside?",
    plans: ["Classified. No capabilities have been disclosed."],
  },
];

export const buildings = [...projects, ...labs];
