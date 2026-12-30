export type SceneMeta = {
  id: number;
  label: string;
  suggestions: string[];
};

export const SCENE_META: Record<number, SceneMeta> = {
  0: {
    id: 0,
    label: "Opening Frost",
    suggestions: [
      "What is Aevion Studio?",
      "Who built this experience?",
      "Take me to the city map",
    ],
  },
  1: {
    id: 1,
    label: "Garden Scene",
    suggestions: [
      "How was this 3D website developed?",
      "Show me your best projects",
      "What does this scene represent?",
    ],
  },
  2: {
    id: 2,
    label: "Glass Refraction",
    suggestions: [
      "Explain the WebGL effects here",
      "What AI projects have you built?",
      "Can you build a website for my business?",
    ],
  },
  3: {
    id: 3,
    label: "Tunnel & Vault",
    suggestions: [
      "Show me your technical expertise",
      "How do you optimize 3D performance?",
      "Take me to the city map",
    ],
  },
  4: {
    id: 4,
    label: "Aerial Approach",
    suggestions: [
      "Tell me about Aevion Labs",
      "How is progressive loading handled?",
      "How can I collaborate with Sai?",
    ],
  },
  5: {
    id: 5,
    label: "Aevion World Map",
    suggestions: [
      "Show me your best projects",
      "Open ASTRA DEFENSE",
      "Tell me about Aevion Labs",
    ],
  },
};

export type AllowedAction = {
  type: "navigate_scene" | "open_project" | "open_collaborate" | "restart_journey";
  label: string;
  sceneIndex?: number;
  projectIndex?: number;
};

export function validateAction(raw: unknown, maxProjectIndex: number): AllowedAction | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<AllowedAction>;
  if (typeof candidate.label !== "string" || !candidate.label.trim()) return null;
  const label = candidate.label.trim().slice(0, 48);

  if (candidate.type === "open_collaborate") {
    return { type: "open_collaborate", label };
  }
  if (candidate.type === "restart_journey") {
    return { type: "restart_journey", sceneIndex: 0, label };
  }
  if (
    candidate.type === "navigate_scene" &&
    typeof candidate.sceneIndex === "number" &&
    Number.isInteger(candidate.sceneIndex) &&
    candidate.sceneIndex >= 0 &&
    candidate.sceneIndex <= 5
  ) {
    return { type: "navigate_scene", sceneIndex: candidate.sceneIndex, label };
  }
  if (
    candidate.type === "open_project" &&
    typeof candidate.projectIndex === "number" &&
    Number.isInteger(candidate.projectIndex) &&
    candidate.projectIndex >= 0 &&
    candidate.projectIndex <= maxProjectIndex
  ) {
    return { type: "open_project", projectIndex: candidate.projectIndex, label };
  }
  return null;
}
