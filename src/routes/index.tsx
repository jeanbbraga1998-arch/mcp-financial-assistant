import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChatMessage, type Message } from "@/components/ChatMessage";
import { SummaryPanel } from "@/components/SummaryPanel";
import { SUGGESTIONS, answerQuestion } from "@/lib/chatEngine";

const TITLE = "FinSight MCP — Consultor Financeiro Pessoal";
const DESCRIPTION =
  "Converse com um consultor financeiro sobre saldos, cartões e gastos de um sandbox fictício da Plaid, com valores em USD e BRL.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const WELCOME: Message = {
  id: 0,
  role: "assistant",
  answer: {
    source: "Guia do assistente",
    blocks: [
      {
        kind: "text",
        text: "Olá! Sou o **consultor financeiro do FinSight**. Pergunte sobre saldos, cartões, gastos por categoria ou por mês, estornos e padrões de consumo.",
      },
      {
        kind: "note",
        text: "Respondo com os dados fictícios do sandbox da Plaid, em USD e BRL. Use uma das sugestões abaixo para começar.",
      },
    ],
  },
};

function Index() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 1) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    const id = nextId.current;
    nextId.current += 2;
    setMessages((prev) => [
      ...prev,
      { id, role: "user", text: q },
      { id: id + 1, role: "assistant", answer: answerQuestion(q) },
    ]);
    setInput("");
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <div
        role="note"
        className="sticky top-0 z-20 bg-warning px-4 py-2 text-center text-xs font-medium leading-snug text-warning-foreground sm:text-sm"
      >
        ⚠️ Ambiente de Demonstração (Sandbox): Os saldos, contas e transações exibidos são dados
        fictícios extraídos via MCP da Plaid (First Platypus Bank) para fins educacionais.
      </div>

      <header className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-6">
        <img src="/favicon.svg" alt="" width={36} height={36} className="size-9 shrink-0 rounded-lg" />
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold tracking-tight text-foreground">
            FinSight MCP
          </h1>
          <p className="truncate text-xs text-muted-foreground">Consultor Financeiro Pessoal</p>
        </div>
        <span className="ml-auto hidden shrink-0 items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground sm:flex">
          <span className="size-1.5 rounded-full bg-positive" />
          Respostas locais, sem internet
        </span>
      </header>

      <div className="grid min-h-0 flex-1 gap-4 p-4 sm:p-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="order-2 lg:order-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <SummaryPanel />
        </div>

        <main className="order-1 flex h-[75dvh] lg:order-2 lg:h-auto min-h-[70dvh] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-background/60 lg:min-h-0">
          <div
            className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5"
            role="log"
            aria-label="Conversa com o consultor"
          >
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} />
            ))}
            <div ref={endRef} />
          </div>

          <div className="border-t border-border bg-card/60 p-3 sm:p-4">
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  className="shrink-0 whitespace-nowrap rounded-full border border-border bg-secondary px-3 py-1.5 text-left text-xs text-secondary-foreground transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {s}
                </button>
              ))}
            </div>
            <form onSubmit={onSubmit} className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Sua pergunta"
                placeholder="Pergunte sobre saldos, cartões ou gastos…"
                autoComplete="off"
                className="min-w-0 flex-1 rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="shrink-0 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-opacity disabled:opacity-40 disabled:shadow-none"
              >
                Enviar
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
