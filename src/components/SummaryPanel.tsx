import type { ReactNode } from "react";
import { MONTHS, RATE_LABEL, creditSummary, fmtBRL, fmtUSD, getAccount, inMonth, toBRL, totalInflow, totalSpent } from "@/lib/finance";

function Money({ usd, size = "lg" }: { usd: number; size?: "lg" | "sm" }) {
  return (
    <div className="min-w-0">
      <p
        className={
          size === "lg"
            ? "font-mono text-2xl font-semibold tracking-tight text-foreground"
            : "font-mono text-sm font-medium text-foreground"
        }
      >
        {fmtUSD(usd)}
      </p>
      <p className={`font-mono text-muted-foreground ${size === "lg" ? "text-sm" : "text-xs"}`}>
        {fmtBRL(toBRL(usd))}
      </p>
    </div>
  );
}

function Card({ label, tag, children }: { label: string; tag: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </h3>
        <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
          {tag}
        </span>
      </div>
      {children}
    </section>
  );
}

function CreditCardSummary({ name }: { name: string }) {
  const c = creditSummary(getAccount(name));
  return (
    <Card label={name} tag="cartão">
      <p className="text-xs text-muted-foreground">Limite disponível</p>
      <Money usd={c.available ?? 0} />
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary"
        role="img"
        aria-label={`${c.usage ?? 0}% do limite utilizado`}
      >
        <div className="h-full rounded-full bg-negative" style={{ width: `${c.usage ?? 0}%` }} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-negative">Fatura atual</p>
          <Money usd={c.invoice} size="sm" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Limite total</p>
          <Money usd={c.limit ?? 0} size="sm" />
        </div>
      </div>
    </Card>
  );
}

export function SummaryPanel() {
  const checking = getAccount("Plaid Checking");
  return (
    <aside aria-label="Resumo rápido" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Resumo rápido</h2>
        <span className="whitespace-nowrap rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 font-mono text-[11px] text-primary">
          Cotação fictícia: {RATE_LABEL}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <Card label="Plaid Checking" tag="conta corrente">
          <p className="text-xs text-muted-foreground">Saldo disponível</p>
          <Money usd={checking.balances.available ?? 0} />
          <div className="mt-3 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">Saldo atual</p>
            <Money usd={checking.balances.current} size="sm" />
          </div>
        </Card>
        <CreditCardSummary name="Plaid Credit Card" />
        <CreditCardSummary name="Plaid Business Credit Card" />
        <Card label="Total gasto no período" tag="nov–dez/2026">
          <Money usd={totalSpent()} />
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3">
            {MONTHS.map((m) => (
              <div key={m.key}>
                <p className="text-xs text-muted-foreground">{m.label}</p>
                <Money usd={totalSpent(inMonth(m.key))} size="sm" />
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Entradas e estornos:{" "}
            <span className="font-mono text-positive">{fmtUSD(totalInflow())}</span>{" "}
            <span className="font-mono">({fmtBRL(toBRL(totalInflow()))})</span>
          </p>
        </Card>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Valores originais em USD e equivalentes em BRL. Saídas incluem pagamentos e transferências.
      </p>
    </aside>
  );
}
