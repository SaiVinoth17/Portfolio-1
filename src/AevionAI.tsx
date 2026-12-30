import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { buildings, contact } from "./companies";
import "./aevion-ai.css";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
  projects?: number[];
};

const STARTERS = [
  "What has Aevion Studio built?",
  "Tell me about Aevion Labs",
  "How do I start a project?",
];

const WELCOME: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Welcome to Aevion Studio. Ask about our shipped projects, Aevion Labs concepts, tech stack, or how to collaborate with Sai Rio.",
};

function findMentionedProjects(text: string): number[] {
  const lower = text.toLowerCase();
  const hits: number[] = [];
  buildings.forEach((b, idx) => {
    if (b.name.length > 3 && lower.includes(b.name.toLowerCase())) hits.push(idx);
  });
  return hits.slice(0, 3);
}

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenProject: (index: number) => void;
  onExited: () => void;
};

export default function AevionAI({ open, onClose, onOpenProject, onExited }: Props) {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(STARTERS);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const lastUserRef = useRef<string | null>(null);
  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;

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

  async function send(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;
    lastUserRef.current = text;
    const userMsg: Message = { id: `u-${Date.now()}`, role: "user", content: text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => !m.error && m.id !== "welcome")
            .slice(-8)
            .map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });
      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        suggestions?: string[];
      };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || "Unable to reach Aevion AI right now.");
      }
      const reply = data.reply;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: reply,
          projects: findMentionedProjects(reply),
        },
      ]);
      if (Array.isArray(data.suggestions) && data.suggestions.length) {
        setSuggestions(data.suggestions.slice(0, 3));
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      const msg = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content: msg,
          error: true,
        },
      ]);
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
            <p className="aevion-ai__meta">Powered by NVIDIA NIM</p>
          </div>
        </div>
        <button
          type="button"
          className="aevion-ai__close"
          aria-label="Close Aevion AI"
          onClick={onClose}
        >
          ×
        </button>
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
            <p>{m.content}</p>
            {m.projects && m.projects.length > 0 && (
              <div className="aevion-ai__links">
                {m.projects.map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onOpenProject(idx)}
                  >
                    Open {buildings[idx].name} ↗
                  </button>
                ))}
              </div>
            )}
            {m.error && (
              <div className="aevion-ai__links">
                {lastUserRef.current && (
                  <button type="button" onClick={() => void send(lastUserRef.current!)}>
                    Retry
                  </button>
                )}
                <a href={contact}>Email Studio ↗</a>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="aevion-ai__msg aevion-ai__msg--assistant is-typing" aria-label="Thinking">
            <span />
            <span />
            <span />
          </div>
        )}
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
          placeholder="Ask about projects, labs, or services..."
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
