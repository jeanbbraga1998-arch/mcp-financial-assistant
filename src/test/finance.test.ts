import { describe, expect, it } from "vitest";
import { accounts, transactions } from "@/data/plaidSandboxData";
import {
  creditSummary,
  getAccount,
  inMonth,
  spendingByCategory,
  toBRL,
  totalInflow,
  totalSpent,
} from "@/lib/finance";
import { SUGGESTIONS, answerQuestion, type Answer } from "@/lib/chatEngine";

const flat = (a: Answer) =>
  a.blocks
    .map((b) => (b.kind === "table" ? b.rows.map((r) => r.join(" | ")).join("\n") : b.text))
    .join("\n");

describe("regras financeiras", () => {
  it("converte 1 USD em 5,80 BRL", () => {
    expect(toBRL(1)).toBe(5.8);
    expect(toBRL(100)).toBe(580);
  });

  it("trata valores positivos como gastos e negativos como entradas", () => {
    expect(totalSpent(inMonth("2026-11"))).toBe(9965.23);
    expect(totalSpent(inMonth("2026-12"))).toBe(11149.46);
    expect(totalSpent()).toBe(21114.69);
    expect(totalInflow()).toBe(504.22);
  });

  it("em cartões, current é a fatura e o disponível é limit - current quando available é null", () => {
    const personal = creditSummary(getAccount("Plaid Credit Card"));
    expect(personal.invoice).toBe(410);
    expect(personal.available).toBe(1590);
    const business = creditSummary(getAccount("Plaid Business Credit Card"));
    expect(business.invoice).toBe(5020);
    expect(business.available).toBe(4980);
  });

  it("agrupa gastos pela categoria principal", () => {
    const dec = spendingByCategory(inMonth("2026-12"));
    expect(dec.find((c) => c.category === "Food and Drink")?.total).toBe(1105.73);
    expect(dec.find((c) => c.category === "Travel")?.total).toBe(511.73);
  });

  it("mantém os dados do sandbox intactos", () => {
    expect(accounts).toHaveLength(14);
    expect(transactions).toHaveLength(25);
  });
});

describe("motor de chat", () => {
  it("responde o saldo disponível da conta corrente em USD e BRL", () => {
    const t = flat(answerQuestion("Qual é o meu saldo disponível?"));
    expect(t).toContain("US$ 100,00 (R$ 580,00)");
  });

  it("responde o limite disponível dos cartões", () => {
    const t = flat(answerQuestion("Quanto ainda tenho de limite no cartão?"));
    expect(t).toContain("US$ 1.590,00 (R$ 9.222,00)");
    expect(t).toContain("US$ 4.980,00 (R$ 28.884,00)");
  });

  it("compara novembro e dezembro", () => {
    const t = flat(answerQuestion("Compare meus gastos de Novembro e Dezembro"));
    expect(t).toContain("US$ 9.965,23");
    expect(t).toContain("US$ 11.149,46");
  });

  it("explica a dívida do cartão e a arquitetura MCP", () => {
    expect(flat(answerQuestion("Por que o saldo do cartão aparece como dívida?"))).toContain("fatura");
    expect(flat(answerQuestion("Como funciona a arquitetura MCP?"))).toContain("Pluggy");
  });

  it("responde contas específicas, estornos e estabelecimentos", () => {
    expect(flat(answerQuestion("Qual o saldo da poupança?"))).toContain("US$ 210,00");
    expect(flat(answerQuestion("Tive algum estorno?"))).toContain("US$ 504,22");
    expect(flat(answerQuestion("Quanto gastei com Uber?"))).toContain("US$ 23,46");
  });

  it("toda sugestão recebe uma resposta com dados", () => {
    for (const s of SUGGESTIONS) expect(answerQuestion(s).source).not.toBe("Guia do assistente");
  });
});
