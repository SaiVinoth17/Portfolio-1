import {
  KNOWLEDGE_CHUNKS,
  PROJECT_ALLOWLIST,
  SCENE_CATALOG,
  type Intent,
  type KnowledgeChunk,
  type Persona,
} from "./knowledge.js";

export interface RetrievalContext {
  query: string;
  sceneIndex?: number | null;
  projectIndex?: number | null;
  intent?: Intent;
  persona?: Persona;
  maxChunks?: number;
}

export interface RetrievalResult {
  chunks: KnowledgeChunk[];
  groundingGap: boolean;
  topScore: number;
  totalCatalogChars: number;
  retrievedChars: number;
}

const STOP_WORDS = new Set([
  "the", "is", "are", "was", "were", "a", "an", "and", "or", "for", "to", "of",
  "in", "on", "at", "by", "with", "from", "this", "that", "it", "you", "your",
  "me", "my", "can", "do", "does", "did", "have", "has", "about", "tell", "show",
  "please", "what", "who", "how", "why", "where", "when", "which", "i", "we",
]);

// Lightweight synonym + multilingual bridge so Tamil, Hindi, Spanish, French,
// German, and Japanese queries still retrieve the right English KB chunks.
const SYNONYMS: Record<string, string[]> = {
  ai: ["ai", "ml", "machine learning", "artificial intelligence", "agent", "llm", "automation", "intelligence"],
  price: ["price", "pricing", "cost", "budget", "rate", "quote", "fee", "rupee", "dollar", "how much", "precio", "prix", "kosten", "விலை", "कीमत"],
  timeline: ["timeline", "deadline", "how long", "duration", "delivery", "weeks", "months", "sla", "plazo", "délai"],
  founder: ["founder", "sai", "vinoth", "rio", "creator", "owner", "author", "fundador", "fondateur", "நிறுவனர்", "संस्थापक", "創業者"],
  contact: ["contact", "email", "reach", "collaborate", "collaboration", "hire", "phone", "linkedin", "contacto", "contacter", "kontakt", "தொடர்பு", "संपर्क", "連絡"],
  project: ["project", "projects", "work", "portfolio", "built", "case", "showcase", "best", "proyecto", "projet", "projekt", "திட்டம்", "प्रोजेक्ट", "プロジェクト"],
  lab: ["lab", "labs", "upcoming", "concept", "future", "roadmap", "experimental", "next"],
  tech: ["tech", "stack", "skills", "expertise", "webgl", "three", "shader", "glsl", "react", "python", "architecture", "developed", "performance", "optimize"],
  service: ["service", "services", "business", "website", "build for me", "storefront", "ecommerce", "agency", "client", "servicio", "diseño", "சேவை", "वेबसाइट"],
  recruit: ["recruit", "recruiter", "hiring", "resume", "cv", "role", "job", "candidate", "degree", "education", "experience", "salary", "years"],
  scene: ["scene", "chapter", "here", "seeing", "looking", "screen", "current", "page", "view", "map"],
};

const GAP_PATTERNS = [
  /\b(price|pricing|cost|how much|rate|quote|fee|inr|usd|budget|rupees?|dollars?|salary|stipend)\b/i,
  /\b(timeline|deadline|how long|delivery date|turnaround|sla|guarantee|warranty)\b/i,
  /\b(phone|mobile|call me|street address|postal|pin code|whatsapp number)\b/i,
  /\b(linkedin|instagram|twitter|x\.com|facebook|youtube|discord)\b/i,
  /\b(degree|university|college|gpa|cgpa|school|certification|certified|years of (\w+\s+)?experience|(previous|past|former)\s+(compan(y|ies)|employers?|jobs?|roles?)|employed|fortune 500|awards?|revenue|funding|investors?|clients? list)\b/i,
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.+-]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

function expandTerms(query: string): string[] {
  const lower = query.toLowerCase();
  const terms = new Set(tokenize(query));
  for (const [key, list] of Object.entries(SYNONYMS)) {
    if (list.some((w) => lower.includes(w))) {
      terms.add(key);
      for (const w of list.slice(0, 6)) terms.add(w);
    }
  }
  return [...terms];
}

export function isBoundaryOrGapQuery(query: string): boolean {
  return GAP_PATTERNS.some((re) => re.test(query));
}

export function retrieveContext(ctx: RetrievalContext): RetrievalResult {
  const lower = ctx.query.toLowerCase();
  const terms = expandTerms(ctx.query);
  const maxChunks = ctx.maxChunks ?? 4;
  const totalCatalogChars = KNOWLEDGE_CHUNKS.reduce((sum, c) => sum + c.content.length, 0);

  const scored = KNOWLEDGE_CHUNKS.map((chunk) => {
    let score = 0;

    // Exact title or project name match gets highest precision weight.
    const titleLower = chunk.title.toLowerCase();
    if (titleLower.length > 3 && lower.includes(titleLower.split(" (")[0])) score += 16;

    for (const kw of chunk.keywords) {
      if (kw.includes(" ")) {
        if (lower.includes(kw)) score += 5.5;
      } else if (kw.length <= 3) {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, "iu").test(lower)) {
          score += 3;
        }
      } else if (lower.includes(kw)) {
        score += 3;
      }
    }

    for (const term of terms) {
      if (chunk.keywords.some((k) => k.includes(term))) score += 1.6;
      if (chunk.content.toLowerCase().includes(term)) score += 0.9;
    }

    // Active project drawer boost.
    if (typeof ctx.projectIndex === "number" && chunk.projectIndex === ctx.projectIndex) {
      score += 10;
    }

    // Active scene context boost (especially when visitor asks about "this scene" / "here").
    const asksAboutHere = /\b(this|here|seeing|current|screen|scene|chapter|looking)\b/i.test(lower);
    if (typeof ctx.sceneIndex === "number" && chunk.sceneIds?.includes(ctx.sceneIndex)) {
      score += asksAboutHere ? 4.5 : 0.7;
    }

    // Intent & persona alignment boosts from Nemotron Decision 8B.
    if (ctx.intent) {
      const intentMap: Partial<Record<Intent, KnowledgeChunk["category"][]>> = {
        about: ["studio"],
        founder: ["founder"],
        projects: ["project"],
        labs: ["lab"],
        technical: ["architecture", "capabilities"],
        services: ["services", "project"],
        recruitment: ["founder", "capabilities", "project"],
        contact: ["contact", "services"],
        greeting: ["studio"],
      };
      if (intentMap[ctx.intent]?.includes(chunk.category)) score += 3.5;
    }
    if (ctx.persona && chunk.personas?.includes(ctx.persona)) {
      score += 0.8;
    }

    // Special broad query boosts so "best projects" and "AI projects" always return strong real examples.
    if (/\b(best|top|featured|shipped|all|showcase)\b.*\b(project|work|build|site)/i.test(lower) || /\bshow me.*project/i.test(lower)) {
      if (["project-aevion-studio", "project-house-of-petalss", "project-astra-defense", "project-leadforge-os", "project-nilgiris-explorers"].includes(chunk.id)) {
        score += 6;
      }
    }
    if (/\b(ai|ml|machine learning|agent|automation)\b/i.test(lower)) {
      if (["project-leadforge-os", "project-astra-defense", "lab-aevion-nexus", "capabilities-stack"].includes(chunk.id)) {
        score += 6;
      }
    }
    if (/\b(how|developed|built)\b.*\b(3d|webgl|site|website|experience)\b/i.test(lower)) {
      if (["architecture-3d-engine", "project-aevion-studio", "architecture-performance"].includes(chunk.id)) {
        score += 7;
      }
    }
    if (isBoundaryOrGapQuery(ctx.query) && chunk.id === "boundaries-unavailable") {
      score += 12;
    }
    if (isBoundaryOrGapQuery(ctx.query) && chunk.id === "contact-channels") {
      score += 5;
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const selected = scored.filter((s) => s.score >= 2).slice(0, maxChunks);

  // Fallback to studio identity + contact if query had very low lexical overlap.
  const chunks =
    selected.length > 0
      ? selected.map((s) => s.chunk)
      : KNOWLEDGE_CHUNKS.filter((c) => c.id === "studio-identity" || c.id === "contact-channels");

  const topScore = scored[0]?.score ?? 0;
  const groundingGap = isBoundaryOrGapQuery(ctx.query) || topScore < 2.5;
  const retrievedChars = chunks.reduce((sum, c) => sum + c.content.length, 0);

  return { chunks, groundingGap, topScore, totalCatalogChars, retrievedChars };
}

export interface NavigationAction {
  type: "navigate_scene" | "open_project" | "open_collaborate" | "restart_journey";
  label: string;
  sceneIndex?: number;
  projectIndex?: number;
}

// Strict server-side allowlist matcher — guarantees zero hallucinated destinations.
export function resolveAllowedAction(
  query: string,
  decisionAction: string,
): NavigationAction | null {
  const lower = query.toLowerCase();
  const hasNavVerb =
    /\b(take me|go to|navigate|jump|open|visit|show me|scroll to|bring me|back to|restart|start over|explore|launch)\b/i.test(
      lower,
    );

  // Explicit project or lab opening requests.
  for (const item of PROJECT_ALLOWLIST) {
    const nameLower = item.name.toLowerCase();
    if (lower.includes(nameLower) && (hasNavVerb || decisionAction === "open_project")) {
      return {
        type: "open_project",
        projectIndex: item.index,
        label: `Open ${item.name} ↗`,
      };
    }
  }

  // Collaboration CTA shortcut.
  if (
    decisionAction === "open_collaborate" ||
    /\b(collaborat\w*|start a project|hire sai|work together|book a call|email studio)\b/i.test(lower)
  ) {
    return {
      type: "open_collaborate",
      label: "Let's Collaborate →",
    };
  }

  // Restart / beginning.
  if (
    decisionAction === "restart_journey" ||
    /\b(restart|start over|beginning|back to start|opening frost|first scene)\b/i.test(lower)
  ) {
    return {
      type: "restart_journey",
      sceneIndex: 0,
      label: "Return to Opening Scene",
    };
  }

  // Explicit chapter navigation (strictly allowlisted 0..5).
  const scenePatterns: Array<[number, RegExp]> = [
    [5, /\b(city map|aevion world|project map|map scene|buildings|finale|last scene|chapter 5|scene 5|labs district)\b/i],
    [4, /\b(aerial|clouds|origami|flyover|chapter 4|scene 4)\b/i],
    [3, /\b(tunnel|vault|banknotes|money|chapter 3|scene 3)\b/i],
    [2, /\b(glass|refraction|prism|chapter 2|scene 2)\b/i],
    [1, /\b(garden|hands|flower|chapter 1|scene 1)\b/i],
    [0, /\b(frost|orbit gate|chapter 0|scene 0)\b/i],
  ];
  for (const [id, re] of scenePatterns) {
    if (re.test(lower) && (hasNavVerb || decisionAction === "navigate_scene")) {
      return {
        type: "navigate_scene",
        sceneIndex: id,
        label: `Go to ${SCENE_CATALOG[id].shortLabel} →`,
      };
    }
  }

  return null;
}

export function getSceneLabel(sceneIndex?: number | null): string {
  if (typeof sceneIndex !== "number" || !SCENE_CATALOG[sceneIndex]) {
    return SCENE_CATALOG[0].name;
  }
  return SCENE_CATALOG[sceneIndex].name;
}
