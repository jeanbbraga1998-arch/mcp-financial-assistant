import type { Answer, Block } from "@/lib/chatEngine";

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-foreground">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  if (block.kind === "text")
    return (
      <p className="text-sm leading-relaxed text-foreground/90">
        <Rich text={block.text} />
      </p>
    );
  if (block.kind === "note")
    return (
      <p className="border-l-2 border-primary/50 pl-3 text-xs leading-relaxed text-muted-foreground">
        {block.text}
      </p>
    );
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-xs">
        <thead className="bg-secondary text-muted-foreground">
          <tr>
            {block.head.map((h) => (
              <th key={h} className="whitespace-nowrap px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, i) => (
            <tr key={i} className="border-t border-border">
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={`px-3 py-2 ${j === 0 ? "text-foreground" : "whitespace-nowrap font-mono text-foreground/85"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; answer: Answer };

export function ChatMessage({ message }: { message: Message }) {
  if (message.role === "user")
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">
          {message.text}
        </p>
      </div>
    );
  return (
    <div className="flex justify-start" data-testid="assistant-message">
      <div className="flex min-w-0 max-w-full flex-col gap-3 rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3.5 sm:max-w-[92%]">
        {message.answer.blocks.map((b, i) => (
          <BlockView key={i} block={b} />
        ))}
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Fonte: {message.answer.source} · dados locais
        </p>
      </div>
    </div>
  );
}
