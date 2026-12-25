import {
  accounts,
  transactions,
  USD_TO_BRL,
  type Account,
  type Transaction,
} from "@/data/plaidSandboxData";

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const toBRL = (usd: number) => round2(usd * USD_TO_BRL);
export const sum = (values: number[]) => round2(values.reduce((a, b) => a + b, 0));

function formatNumber(n: number) {
  const parts = Math.abs(n).toFixed(2).split(".");
  const int = (parts[0] ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${n < 0 ? "-" : ""}${int},${parts[1] ?? "00"}`;
}

export const fmtUSD = (n: number) => `US$ ${formatNumber(n)}`;
export const fmtBRL = (n: number) => `R$ ${formatNumber(n)}`;
/** Valor original em USD seguido do equivalente em BRL. */
export const dual = (usd: number) => `${fmtUSD(usd)} (${fmtBRL(toBRL(usd))})`;
export const RATE_LABEL = "1 USD = R$ 5,80";

export function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}/${y ?? ""}`;
}

export const MONTHS = [
  { key: "2026-11", label: "Novembro/2026" },
  { key: "2026-12", label: "Dezembro/2026" },
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  "Food and Drink": "Alimentação e bebidas",
  Travel: "Viagem e transporte",
  Payment: "Pagamentos",
  Transfer: "Transferências",
  Shops: "Compras",
  Recreation: "Lazer",
};
export const UNCATEGORIZED = "Sem categoria";

export const categoryOf = (t: Transaction) => t.category?.[0] ?? UNCATEGORIZED;
export function categoryLabel(c: string) {
  const pt = CATEGORY_LABELS[c];
  return pt ? `${pt} (${c})` : c;
}

// Regra Plaid: amount > 0 é SAÍDA/GASTO; amount < 0 é ENTRADA/ESTORNO.
export const isExpense = (t: Transaction) => t.amount > 0;
export const isInflow = (t: Transaction) => t.amount < 0;
export const expenses = (list: Transaction[] = transactions) => list.filter(isExpense);
export const inflows = (list: Transaction[] = transactions) => list.filter(isInflow);
export const inMonth = (key: string, list: Transaction[] = transactions) =>
  list.filter((t) => t.date.startsWith(key));
export const totalSpent = (list: Transaction[] = transactions) =>
  sum(expenses(list).map((t) => t.amount));
export const totalInflow = (list: Transaction[] = transactions) =>
  sum(inflows(list).map((t) => -t.amount));

export function spendingByCategory(list: Transaction[] = transactions) {
  const map = new Map<string, { total: number; count: number }>();
  for (const t of expenses(list)) {
    const c = categoryOf(t);
    const cur = map.get(c) ?? { total: 0, count: 0 };
    map.set(c, { total: round2(cur.total + t.amount), count: cur.count + 1 });
  }
  return [...map.entries()]
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => b.total - a.total);
}

export function getAccount(name: string): Account {
  const a = accounts.find((x) => x.name === name);
  if (!a) throw new Error(`Conta não encontrada: ${name}`);
  return a;
}

/** Em contas de crédito, `current` é a fatura/dívida; disponível = limit - current quando `available` é null. */
export function creditSummary(a: Account) {
  const limit = a.balances.limit;
  const invoice = a.balances.current;
  const available =
    a.balances.available ?? (limit !== null ? round2(limit - invoice) : null);
  const usage = limit ? round2((invoice / limit) * 100) : null;
  return { invoice, limit, available, usage };
}

export const creditCards = () => accounts.filter((a) => a.type === "credit");

export function consolidated() {
  const of = (type: Account["type"]) =>
    sum(accounts.filter((a) => a.type === type).map((a) => a.balances.current));
  const deposits = of("depository");
  const investments = of("investment");
  const cards = of("credit");
  const loans = of("loan");
  const assets = round2(deposits + investments);
  const debts = round2(cards + loans);
  return { deposits, investments, cards, loans, assets, debts, net: round2(assets - debts) };
}
