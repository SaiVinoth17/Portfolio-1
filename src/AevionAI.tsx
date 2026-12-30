import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { buildings, CONTACT } from "./companies";
import { SCENE_META, validateAction, type AllowedAction } from "./aiContext";
import "./aevion-ai.css";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
  streaming?: boolean;
  projects?: number[];
  action?: AllowedAction | null;
  persona?: string;
  showContactActions?: boolean;
};

const STORAGE_KEY = "aevion-ai-session-v1";

const WELCOME: Message = {
  id: "welcome",
  role: "assistant",
  content:
    `Ask about Aevion Studio, shipped projects, Aevion Labs concepts, the WebGL architecture behind what you're seeing, or how to collaborate with ${CONTACT.founder}.`,
};

function findMentionedProjects(text: string): number[] {
  const lower = text.toLowerCase();
  const hits: number[] = [];
  buildings.forEach((b, idx) => {
    if (b.name.length > 3 && lower.includes(b.name.toLowerCase())) hits.push(idx);
  });
  return hits.slice(0, 3);
}

function loadSessionMessages(): Message[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [WELCOME];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return [WELCOME];
    const valid = parsed
      .filter(
        (m): m is Message =>
          !!m &&
          typeof m === "object" &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          !m.streaming,
      )
      .slice(-20);
    return valid.length ? valid : [WELCOME];
  } catch {
    return [WELCOME];
  }
}

function saveSessionMessages(messages: Message[]) {
  try {
    const clean = messages.filter((m) => !m.streaming && !m.error).slice(-20);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

type Props = {
  open: boolean;
  sceneIndex: number;
  projectIndex: number | null;
  onClose: () => void;
  onOpenProject: (index: number) => void;
  onNavigateScene: (sceneIndex: number) => void;
  onRestart: () => void;
  onExited: () => void;
};

export default function AevionAI({
  open,
  sceneIndex,
  projectIndex,
  onClose,
  onOpenProject,
  onNavigateScene,
  onRestart,
  onExited,
}: Props) {
  const sceneMeta = SCENE_META[sceneIndex] ?? SCENE_META[0];
  const [messages, setMessages] = useState<Message[]>(() => loadSessionMessages());
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [dynamicSuggestions, setDynamicSuggestions] = useState<string[] | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const lastUserRef = useRef<string | null>(null);
  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;

  const suggestions = dynamicSuggestions ?? sceneMeta.suggestions;

  useEffect(() => {
    saveSessionMessages(messages);
  }, [messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      tweenRef.current?.kill();
    };
  }, []);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      tweenRef.current?.kill();
      if (open) {
        if (reduced) {
          gsap.set(el, { opacity: 1, y: 0, scale: 1 });
        } else {
          tweenRef.current = gsap.fromTo(
            el,
            { opacity: 0, y: 18, scale: 0.9 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.42,
              ease: "power3.out",
              clearProps: "transform",
            },
          );
        }
        requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
      } else {
        if (reduced) {
          gsap.set(el, { opacity: 0 });
          onExitedRef.current();
        } else {
          tweenRef.current = gsap.to(el, {
            opacity: 0,
            y: 14,
            scale: 0.92,
            duration: 0.24,
            ease: "power2.in",
            onComplete: () => onExitedRef.current(),
          });
        }
      }
    }, panelRef);
    return () => ctx.revert();
  }, [open]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  function resetChat() {
    abortRef.current?.abort();
    setLoading(false);
    setDynamicSuggestions(null);
    setMessages([WELCOME]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    inputRef.current?.focus({ preventScroll: true });
  }

  function runAction(action: AllowedAction) {
    if (action.type === "open_project" && typeof action.projectIndex === "number") {
      onOpenProject(action.projectIndex);
    } else if (action.type === "navigate_scene" && typeof action.sceneIndex === "number") {
      onNavigateScene(action.sceneIndex);
    } else if (action.type === "restart_journey") {
      onRestart();
    }
  }

  async function send(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;
    lastUserRef.current = text;
    const userMsg: Message = { id: `u-${Date.now()}`, role: "user", content: text };
    const assistantId = `a-${Date.now() + 1}`;
    const historyForApi = [...messages, userMsg]
      .filter((m) => !m.error && !m.streaming && m.id !== "welcome")
      .slice(-8)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: "assistant", content: "", streaming: true },
    ]);
    setInput("");
    setLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          messages: historyForApi,
          sceneIndex,
          projectIndex,
          stream: true,
        }),
        signal: controller.signal,
      });

      const contentType = res.headers.get("content-type") || "";
      if (!res.ok) {
        let errMsg = "Unable to reach Aevion AI right now. Please try again shortly.";
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) errMsg = errJson.error;
        } catch {
          // Keep default error text.
        }
        throw new Error(errMsg);
      }

      if (!contentType.includes("text/event-stream") || !res.body) {
        const data = (await res.json()) as {
          reply?: string;
          suggestions?: string[];
          action?: unknown;
          persona?: string;
          showContactActions?: boolean;
        };
        const reply = data.reply || "";
        const validAction = validateAction(data.action, buildings.length - 1);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: reply,
                  streaming: false,
                  action: validAction,
                  persona: data.persona,
                  showContactActions: Boolean(data.showContactActions),
                  projects: findMentionedProjects(reply).filter(
                    (idx) => !(validAction?.type === "open_project" && validAction.projectIndex === idx),
                  ),
                }
              : m,
          ),
        );
        if (Array.isArray(data.suggestions) && data.suggestions.length) {
          setDynamicSuggestions(data.suggestions.slice(0, 3));
        }
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";
      let resolvedAction: AllowedAction | null = null;
      let persona: string | undefined;
      let showContactActions = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const block of events) {
          const lines = block.split("\n");
          let eventName = "message";
          let dataLine = "";
          for (const line of lines) {
            if (line.startsWith("event:")) eventName = line.slice(6).trim();
            else if (line.startsWith("data:")) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;
          const parsed = JSON.parse(dataLine) as {
            text?: string;
            reply?: string;
            error?: string;
            suggestions?: string[];
            action?: unknown;
            persona?: string;
            showContactActions?: boolean;
          };
          if (eventName === "meta") {
            resolvedAction = validateAction(parsed.action, buildings.length - 1);
            persona = parsed.persona;
            showContactActions = Boolean(parsed.showContactActions);
            if (Array.isArray(parsed.suggestions) && parsed.suggestions.length) {
              setDynamicSuggestions(parsed.suggestions.slice(0, 3));
            }
          } else if (eventName === "delta" && parsed.text) {
            accumulated += parsed.text;
            const snapshot = accumulated;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot } : m)),
            );
          } else if (eventName === "error") {
            throw new Error(parsed.error || "Connection interrupted. Please try again.");
          } else if (eventName === "done") {
            const finalText = (parsed.reply || accumulated).trim();
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: finalText,
                      streaming: false,
                      action: resolvedAction,
                      persona,
                      showContactActions,
                      projects: findMentionedProjects(finalText).filter(
                        (idx) =>
                          !(resolvedAction?.type === "open_project" && resolvedAction.projectIndex === idx),
                      ),
                    }
                  : m,
              ),
            );
          }
        }
      }
      // Guarantee streaming flag clears even if server closed cleanly without a trailing done frame.
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId && m.streaming
            ? {
                ...m,
                content: accumulated.trim() || "Please try asking again.",
                streaming: false,
                action: resolvedAction,
                persona,
                showContactActions,
                projects: findMentionedProjects(accumulated).filter(
                  (idx) =>
                    !(resolvedAction?.type === "open_project" && resolvedAction.projectIndex === idx),
                ),
              }
            : m,
        ),
      );
    } catch (err) {
      if (controller.signal.aborted) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.trim().length > 0));
        return;
      }
      const msg = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: msg, streaming: false, error: true } : m,
        ),
      );
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }

  function stopEvent(e: React.SyntheticEvent) {
    e.stopPropagation();
  }

  return (
    <div
      id="aevion-ai-panel"
      ref={panelRef}
      className="aevion-ai"
      role="dialog"
      aria-modal="false"
      aria-labelledby="aevion-ai-title"
      data-lenis-prevent
      onClick={stopEvent}
      onWheel={stopEvent}
      onTouchMove={stopEvent}
      onPointerDown={stopEvent}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
          return;
        }
        e.stopPropagation();
      }}
    >
      <div className="aevion-ai__head">
        <div className="aevion-ai__identity">
          <span className="aevion-ai__orb" aria-hidden="true">
            <img src="/projects/mark.png" alt="" />
          </span>
          <div>
            <h2 id="aevion-ai-title">AEVION AI</h2>
            <p className="aevion-ai__meta">{sceneMeta.label} · NVIDIA NIM</p>
          </div>
        </div>
        <div className="aevion-ai__head-actions">
          {messages.length > 1 && (
            <button
              type="button"
              className="aevion-ai__icon-btn"
              aria-label="New conversation"
              title="New conversation"
              onClick={resetChat}
            >
              ↺
            </button>
          )}
          <button
            type="button"
            className="aevion-ai__icon-btn"
            aria-label="Close Aevion AI"
            onClick={onClose}
          >
            ×
          </button>
        </div>
      </div>

      <div
        ref={listRef}
        className="aevion-ai__messages"
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        data-lenis-prevent
        onWheel={stopEvent}
        onTouchMove={stopEvent}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`aevion-ai__msg aevion-ai__msg--${m.role}${m.error ? " is-error" : ""}`}
          >
            {m.streaming && !m.content ? (
              <div className="aevion-ai__dots" aria-label="Thinking">
                <span />
                <span />
                <span />
              </div>
            ) : (
              <p>
                {m.content.replace(/\*\*/g, "")}
                {m.streaming && <span className="aevion-ai__caret" aria-hidden="true" />}
              </p>
            )}
            {!m.streaming &&
              (m.action ||
                (m.projects && m.projects.length > 0) ||
                m.showContactActions ||
                m.persona === "client") && (
              <div className="aevion-ai__links">
                {m.action && m.action.type !== "open_collaborate" && (
                  <button
                    type="button"
                    className="is-primary"
                    onClick={() => runAction(m.action!)}
                  >
                    {m.action.label}
                  </button>
                )}
                {m.projects?.map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onOpenProject(idx)}
                  >
                    Open {buildings[idx].name} ↗
                  </button>
                ))}
                {(m.showContactActions ||
                  m.persona === "client" ||
                  m.action?.type === "open_collaborate") && (
                  <>
                    <a className="is-cta" href={CONTACT.phoneHref}>
                      Call ↗
                    </a>
                    <a
                      className="is-cta"
                      href={CONTACT.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp ↗
                    </a>
                    <a className="is-cta" href={CONTACT.emailHref}>
                      Email ↗
                    </a>
                  </>
                )}
              </div>
            )}
            {m.error && (
              <div className="aevion-ai__links">
                {lastUserRef.current && (
                  <button type="button" onClick={() => void send(lastUserRef.current!)}>
                    Retry
                  </button>
                )}
                <a href={CONTACT.phoneHref}>Call ↗</a>
                <a href={CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer">
                  WhatsApp ↗
                </a>
                <a href={CONTACT.emailHref}>Email ↗</a>
              </div>
            )}
          </div>
        ))}
      </div>

      {!loading && suggestions.length > 0 && (
        <div className="aevion-ai__chips" aria-label="Suggested questions">
          {suggestions.map((chip) => (
            <button key={chip} type="button" onClick={() => void send(chip)}>
              {chip}
            </button>
          ))}
        </div>
      )}

      <form
        className="aevion-ai__form"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <label htmlFor="aevion-ai-input" className="aevion-ai__sr">
          Ask Aevion AI
        </label>
        <input
          id="aevion-ai-input"
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about projects, tech, or collaborating..."
          autoComplete="off"
          maxLength={600}
          disabled={loading}
        />
        <button
          type="submit"
          className="aevion-ai__send"
          aria-label="Send message"
          disabled={loading || !input.trim()}
        >
          ↑
        </button>
      </form>
    </div>
  );
}
