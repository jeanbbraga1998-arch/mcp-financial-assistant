import { accounts, transactions, type Account, type Transaction } from "@/data/plaidSandboxData";
import {
  MONTHS,
  RATE_LABEL,
  UNCATEGORIZED,
  categoryLabel,
  categoryOf,
  consolidated,
  creditCards,
  creditSummary,
  dual,
  expenses,
  fmtBRL,
  fmtDate,
  fmtUSD,
  inMonth,
  inflows,
  round2,
  spendingByCategory,
  sum,
  toBRL,
  totalInflow,
  totalSpent,
} from "@/lib/finance";

export type Block =
  | { kind: "text"; text: string }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "note"; text: string };

export interface Answer {
  blocks: Block[];
  /** Qual parte dos dados locais foi lida para responder. */
  source: string;
}

export const SUGGESTIONS = [
  "Qual é o meu saldo disponível?",
  "Quanto ainda tenho de limite no cartão?",
  "Quais foram meus gastos por categoria?",
  "Compare meus gastos de Novembro e Dezembro",
  "Por que o saldo do cartão aparece como dívida?",
];

const SRC_ACCOUNTS = "Plaid Sandbox · contas";
const SRC_TX = "Plaid Sandbox · transações";

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const text = (t: string): Block => ({ kind: "text", text: t });
const note = (t: string): Block => ({ kind: "note", text: t });
const money = (usd: number) => [fmtUSD(usd), fmtBRL(toBRL(usd))];

const ACCOUNT_MATCHERS: [string, RegExp][] = [
  ["Plaid Business Credit Card", /business|empresarial|cartao da empresa/],
  ["Plaid Credit Card", /plaid credit card|cartao pessoal/],
  ["Plaid Home Equity Line of Credit", /home equity|heloc/],
  ["Plaid Checking", /checking|corrente/],
  ["Plaid Saving", /saving|poupanca/],
  ["Plaid CD", /\bcd\b|certificado de deposito/],
  ["Plaid Money Market", /money market/],
  ["Plaid IRA", /\bira\b/],
  ["Plaid 401k", /401/],
  ["Plaid Student Loan", /student|estudantil/],
  ["Plaid Mortgage", /mortgage|hipoteca/],
  ["Plaid HSA", /\bhsa\b|conta saude/],
  ["Plaid Cash Management", /cash management/],
  ["Plaid Auto Loan", /auto loan|\bauto\b|veiculo|carro/],
];

const CATEGORY_MATCHERS: [string, RegExp][] = [
  ["Food and Drink", /food|drink|aliment|comida|restaurante|bebida|lanche/],
  ["Travel", /travel|viage|transporte|passage|aere/],
  ["Payment", /payment|pagamento/],
  ["Transfer", /transfer/],
  ["Shops", /shops?\b|compras|loja/],
  ["Recreation", /recreation|lazer|academia|recreac/],
  [UNCATEGORIZED, /sem categoria|nao categorizad/],
];

const TYPE_LABEL: Record<Account["type"], string> = {
  depository: "Conta de depósito",
  credit: "Cartão de crédito",
  investment: "Investimento",
  loan: "Empréstimo",
};

function monthsIn(q: string) {
  return MONTHS.filter((m) =>
    m.key === "2026-11" ? /novembro|\bnov\b/.test(q) : /dezembro|\bdez\b/.test(q),
  );
}

function txRows(list: Transaction[]) {
  return list.map((t) => [
    fmtDate(t.date),
    t.merchant_name ?? t.name,
    categoryLabel(categoryOf(t)),
    ...money(Math.abs(t.amount)),
  ]);
}
const TX_HEAD = ["Data", "Descrição", "Categoria", "USD", "BRL"];

function accountDetail(a: Account): Answer {
  const b = a.balances;
  if (a.type === "credit") {
    const c = creditSummary(a);
    return {
      source: SRC_ACCOUNTS,
      blocks: [
        text(`**${a.name}** (${TYPE_LABEL[a.type]})`),
        {
          kind: "table",
          head: ["Item", "USD", "BRL"],
          rows: [
            ["Fatura atual (dívida)", ...money(c.invoice)],
            ["Limite total", ...money(c.limit ?? 0)],
            ["Limite disponível", ...money(c.available ?? 0)],
          ],
        },
        note(
          `Em cartões, o campo "current" da Plaid é a fatura em aberto. ${c.usage ?? 0}% do limite está em uso.`,
        ),
      ],
    };
  }
  const rows: string[][] = [];
  if (a.type === "loan") {
    rows.push(["Saldo devedor", ...money(b.current)]);
    if (b.limit !== null) rows.push(["Limite da linha", ...money(b.limit)]);
    if (b.available !== null) rows.push(["Disponível para saque", ...money(b.available)]);
  } else {
    rows.push(["Saldo atual", ...money(b.current)]);
    if (b.available !== null) rows.push(["Saldo disponível", ...money(b.available)]);
  }
  const blocks: Block[] = [
    text(`**${a.name}** (${TYPE_LABEL[a.type]} · ${a.subtype})`),
    { kind: "table", head: ["Item", "USD", "BRL"], rows },
  ];
  if (a.type === "loan") blocks.push(note("Em empréstimos, o saldo representa quanto ainda é devido."));
  else if (b.available === null)
    blocks.push(note("A Plaid não informa saldo disponível para esta conta, apenas o saldo atual."));
  else if (b.available !== b.current)
    blocks.push(
      note(
        `A diferença de ${dual(round2(b.current - b.available))} entre saldo atual e disponível costuma ser de lançamentos pendentes.`,
      ),
    );
  return { source: SRC_ACCOUNTS, blocks };
}

function availableBalance(): Answer {
  const checking = accounts.find((a) => a.name === "Plaid Checking");
  const liquid = accounts.filter((a) => a.type === "depository" && a.balances.available !== null);
  const totalLiquid = sum(liquid.map((a) => a.balances.available ?? 0));
  return {
    source: SRC_ACCOUNTS,
    blocks: [
      text(
        `Seu saldo disponível na conta corrente (**Plaid Checking**) é de **${dual(checking?.balances.available ?? 0)}**. O saldo atual é ${dual(checking?.balances.current ?? 0)}.`,
      ),
      text("Saldo disponível em todas as contas de depósito:"),
      {
        kind: "table",
        head: ["Conta", "USD", "BRL"],
        rows: [
          ...liquid.map((a) => [a.name, ...money(a.balances.available ?? 0)]),
          ["Total disponível", ...money(totalLiquid)],
        ],
      },
      note(`Conversão pela cotação fictícia ${RATE_LABEL}. O Plaid CD não informa saldo disponível.`),
    ],
  };
}

function consolidatedAnswer(): Answer {
  const c = consolidated();
  return {
    source: SRC_ACCOUNTS,
    blocks: [
      text(`Seu patrimônio líquido consolidado é de **${dual(c.net)}**.`),
      {
        kind: "table",
        head: ["Grupo", "USD", "BRL"],
        rows: [
          ["Contas de depósito", ...money(c.deposits)],
          ["Investimentos", ...money(c.investments)],
          ["Total de ativos", ...money(c.assets)],
          ["Faturas de cartão", ...money(c.cards)],
          ["Empréstimos", ...money(c.loans)],
          ["Total de dívidas", ...money(c.debts)],
          ["Patrimônio líquido", ...money(c.net)],
        ],
      },
      note(
        "Ativos somam o saldo atual de depósitos e investimentos; dívidas somam faturas de cartão e saldos devedores de empréstimos.",
      ),
    ],
  };
}

function groupAnswer(type: Account["type"], title: string, totalLabel: string): Answer {
  const list = accounts.filter((a) => a.type === type);
  return {
    source: SRC_ACCOUNTS,
    blocks: [
      text(title),
      {
        kind: "table",
        head: ["Conta", "USD", "BRL"],
        rows: [
          ...list.map((a) => [a.name, ...money(a.balances.current)]),
          [totalLabel, ...money(sum(list.map((a) => a.balances.current)))],
        ],
      },
    ],
  };
}

function cardsAnswer(): Answer {
  const cards = creditCards();
  const totalAvail = sum(cards.map((a) => creditSummary(a).available ?? 0));
  const totalInvoice = sum(cards.map((a) => creditSummary(a).invoice));
  return {
    source: SRC_ACCOUNTS,
    blocks: [
      text(
        `Somando os dois cartões, você ainda tem **${dual(totalAvail)}** de limite disponível e **${dual(totalInvoice)}** em faturas abertas.`,
      ),
      {
        kind: "table",
        head: ["Cartão", "Fatura atual", "Limite total", "Limite disponível"],
        rows: cards.map((a) => {
          const c = creditSummary(a);
          return [a.name, dual(c.invoice), dual(c.limit ?? 0), dual(c.available ?? 0)];
        }),
      },
      note(
        "Na Plaid, o saldo de um cartão é a fatura utilizada. Quando o disponível não vem informado, ele é calculado como limite − fatura (ex.: 2.000 − 410 = 1.590).",
      ),
    ],
  };
}

function whyDebtAnswer(): Answer {
  const card = accounts.find((a) => a.name === "Plaid Credit Card");
  const c = card ? creditSummary(card) : null;
  return {
    source: SRC_ACCOUNTS,
    blocks: [
      text(
        "Porque cartão de crédito não guarda dinheiro seu: ele registra quanto você **já usou** do limite emprestado pelo banco.",
      ),
      text(
        'Numa conta corrente, o campo "current" da Plaid é o dinheiro que você tem. Numa conta do tipo "credit", o mesmo campo é o valor que você **deve**, ou seja, a fatura atual.',
      ),
      text(
        `Exemplo com o **Plaid Credit Card**: limite de ${dual(c?.limit ?? 0)}, fatura de ${dual(c?.invoice ?? 0)}. O que sobra para gastar é limite − fatura = **${dual(c?.available ?? 0)}**.`,
      ),
      note(
        "Por isso um saldo maior no cartão é uma notícia pior, não melhor: significa mais dívida e menos limite livre.",
      ),
    ],
  };
}

function categoriesAnswer(list: Transaction[], scope: string): Answer {
  const cats = spendingByCategory(list);
  const total = totalSpent(list);
  const blocks: Block[] = [
    text(`Seus gastos por categoria em ${scope} somam **${dual(total)}**:`),
    {
      kind: "table",
      head: ["Categoria", "Lançamentos", "USD", "BRL", "% do total"],
      rows: cats.map((c) => [
        categoryLabel(c.category),
        String(c.count),
        ...money(c.total),
        `${((c.total / total) * 100).toFixed(1).replace(".", ",")}%`,
      ]),
    },
  ];
  if (cats.some((c) => c.category === UNCATEGORIZED))
    blocks.push(
      note('"Sem categoria" reúne lançamentos de novembro que a Plaid entregou sem classificação.'),
    );
  blocks.push(note("Consideradas apenas saídas (valores positivos na Plaid); estornos ficam de fora."));
  return { source: SRC_TX, blocks };
}

function oneCategoryAnswer(category: string, list: Transaction[], scope: string): Answer {
  const items = expenses(list).filter((t) => categoryOf(t) === category);
  if (items.length === 0)
    return {
      source: SRC_TX,
      blocks: [text(`Não há gastos em ${categoryLabel(category)} em ${scope}.`)],
    };
  const blocks: Block[] = [
    text(
      `Em ${scope}, você gastou **${dual(sum(items.map((t) => t.amount)))}** em ${categoryLabel(category)}, em ${items.length} lançamento(s):`,
    ),
    { kind: "table", head: TX_HEAD, rows: txRows(items) },
  ];
  const refunds = inflows(list).filter((t) => categoryOf(t) === category);
  if (refunds.length > 0)
    blocks.push(
      note(
        `Houve também ${dual(sum(refunds.map((t) => -t.amount)))} em estornos/entradas nesta categoria, não descontados acima.`,
      ),
    );
  return { source: SRC_TX, blocks };
}

function compareAnswer(): Answer {
  const [nov, dec] = MONTHS.map((m) => inMonth(m.key));
  const n = nov ?? [];
  const d = dec ?? [];
  const sn = totalSpent(n);
  const sd = totalSpent(d);
  const diff = round2(sd - sn);
  const pct = ((diff / sn) * 100).toFixed(1).replace(".", ",");
  const cats = [...new Set([...spendingByCategory(d), ...spendingByCategory(n)].map((c) => c.category))];
  const catTotal = (list: Transaction[], c: string) =>
    spendingByCategory(list).find((x) => x.category === c)?.total ?? 0;
  const max = (list: Transaction[]) => Math.max(...expenses(list).map((t) => t.amount));
  return {
    source: SRC_TX,
    blocks: [
      text(
        `Em dezembro você gastou **${dual(sd)}**, contra **${dual(sn)}** em novembro: ${diff >= 0 ? "aumento" : "redução"} de **${dual(Math.abs(diff))}** (${pct}%).`,
      ),
      {
        kind: "table",
        head: ["Indicador", "Novembro/2026", "Dezembro/2026"],
        rows: [
          ["Total de saídas", dual(sn), dual(sd)],
          ["Entradas / estornos", dual(totalInflow(n)), dual(totalInflow(d))],
          ["Nº de saídas", String(expenses(n).length), String(expenses(d).length)],
          ["Maior despesa", dual(max(n)), dual(max(d))],
        ],
      },
      text("Por categoria:"),
      {
        kind: "table",
        head: ["Categoria", "Novembro/2026", "Dezembro/2026"],
        rows: cats.map((c) => [categoryLabel(c), dual(catTotal(n, c)), dual(catTotal(d, c))]),
      },
      note(
        "Os lançamentos recorrentes se repetem nos dois meses. A diferença vem de dezembro: depósito inicial do CD (US$ 1.000,00) e gastos extras com academia, lanches e café. Parte de novembro veio da Plaid sem categoria.",
      ),
    ],
  };
}

function monthAnswer(key: string, label: string): Answer {
  const list = inMonth(key);
  return {
    source: SRC_TX,
    blocks: [
      text(
        `Em ${label} você teve **${dual(totalSpent(list))}** em saídas (${expenses(list).length} lançamentos) e ${dual(totalInflow(list))} em entradas/estornos.`,
      ),
      { kind: "table", head: TX_HEAD, rows: txRows(expenses(list)) },
    ],
  };
}

function totalsAnswer(): Answer {
  return {
    source: SRC_TX,
    blocks: [
      text(`No período (novembro e dezembro de 2026) você gastou **${dual(totalSpent())}**.`),
      {
        kind: "table",
        head: ["Mês", "Saídas", "Entradas / estornos"],
        rows: MONTHS.map((m) => [
          m.label,
          dual(totalSpent(inMonth(m.key))),
          dual(totalInflow(inMonth(m.key))),
        ]),
      },
      note("O total inclui pagamentos e transferências, pois na Plaid todo valor positivo é uma saída."),
    ],
  };
}

function topExpensesAnswer(list: Transaction[], scope: string): Answer {
  const top = [...expenses(list)].sort((a, b) => b.amount - a.amount).slice(0, 5);
  return {
    source: SRC_TX,
    blocks: [
      text(`Suas 5 maiores despesas em ${scope}:`),
      { kind: "table", head: TX_HEAD, rows: txRows(top) },
      note(
        "As maiores saídas são transferências e pagamentos automáticos; entre as compras, o valor de US$ 500,00 se repete várias vezes.",
      ),
    ],
  };
}

function inflowsAnswer(list: Transaction[], scope: string): Answer {
  const items = inflows(list);
  if (items.length === 0)
    return { source: SRC_TX, blocks: [text(`Não houve entradas ou estornos em ${scope}.`)] };
  return {
    source: SRC_TX,
    blocks: [
      text(
        `Em ${scope} você recebeu **${dual(totalInflow(list))}** em ${items.length} entrada(s)/estorno(s):`,
      ),
      { kind: "table", head: TX_HEAD, rows: txRows(items) },
      note(
        "Na Plaid, valores negativos são dinheiro entrando. O lançamento da United Airlines é um estorno de passagem; o INTRST PYMNT é um crédito de juros.",
      ),
    ],
  };
}

function patternsAnswer(): Answer {
  const all = expenses();
  const cats = spendingByCategory();
  const top = cats[0];
  const byName = new Map<string, Transaction[]>();
  for (const t of all) byName.set(t.name, [...(byName.get(t.name) ?? []), t]);
  const recurring = [...byName.entries()].filter(
    ([, list]) => new Set(list.map((t) => t.date.slice(0, 7))).size > 1,
  );
  const fiveHundred = all.filter((t) => t.amount === 500).length;
  const avg = round2(totalSpent() / all.length);
  return {
    source: SRC_TX,
    blocks: [
      text("Alguns padrões de consumo nos seus dados:"),
      text(
        `**Maior categoria:** ${top ? categoryLabel(top.category) : "-"}, com ${dual(top?.total ?? 0)}.`,
      ),
      text(
        `**Recorrência:** ${recurring.length} lançamentos se repetem em novembro e dezembro, quase sempre nos mesmos dias e valores.`,
      ),
      text(
        `**Valor repetido:** ${fiveHundred} saídas são de exatamente US$ 500,00 (${fmtBRL(toBRL(500))}). **Valor médio por saída:** ${dual(avg)}.`,
      ),
      {
        kind: "table",
        head: ["Lançamento recorrente", "Vezes", "USD (cada)", "BRL (cada)"],
        rows: recurring.map(([name, list]) => [
          name,
          String(list.length),
          ...money(list[0]?.amount ?? 0),
        ]),
      },
      note("Análise determinística sobre as saídas (valores positivos) de novembro e dezembro de 2026."),
    ],
  };
}

function merchantAnswer(term: string, label: string): Answer {
  const items = transactions.filter((t) => normalize(`${t.name} ${t.merchant_name ?? ""}`).includes(term));
  const spent = totalSpent(items);
  const back = totalInflow(items);
  const blocks: Block[] = [
    text(`Com **${label}** você gastou **${dual(spent)}** no período.`),
    { kind: "table", head: TX_HEAD, rows: txRows(items) },
  ];
  if (back > 0) blocks.push(note(`A lista inclui ${dual(back)} em estornos, não descontados do total.`));
  return { source: SRC_TX, blocks };
}

function architectureAnswer(): Answer {
  return {
    source: "Arquitetura MCP",
    blocks: [
      text("É assim que uma pergunta vira resposta na arquitetura MCP do FinSight:"),
      text("**1. Você pergunta** em português, aqui no chat do banco digital."),
      text(
        "**2. O agente interpreta** a intenção (saldo, cartão, gastos, período) e decide quais ferramentas precisa consultar.",
      ),
      text(
        "**3. MCP de documentação da Pluggy:** o agente consulta a documentação para entender conceitos de Open Finance, como o significado dos campos de contas e transações.",
      ),
      text(
        "**4. MCP da Plaid (sandbox):** o agente lê contas, saldos e transações do banco fictício First Platypus Bank.",
      ),
      text(
        "**5. Regras de negócio:** valores positivos viram gastos, negativos viram entradas, e o saldo de cartão é tratado como fatura. Tudo é convertido para reais pela cotação declarada.",
      ),
      text("**6. Resposta:** o resultado volta em português, com valores em USD e BRL."),
      note(
        "Nesta demonstração, os dados extraídos via MCP estão salvos localmente no app e as respostas são calculadas no seu navegador, sem chave de API e sem chamadas externas.",
      ),
    ],
  };
}

function rateAnswer(): Answer {
  return {
    source: "Cotação declarada",
    blocks: [
      text(
        `Uso a cotação fictícia **${RATE_LABEL}**. Os dados da Plaid vêm em dólar; cada valor aparece no original (USD) e convertido para reais.`,
      ),
      note("É uma cotação de demonstração, não a taxa real do dia."),
    ],
  };
}

function helpAnswer(intro: string): Answer {
  return {
    source: "Guia do assistente",
    blocks: [
      text(intro),
      text(
        "Posso responder sobre: saldo de uma conta ou consolidado, limite e fatura dos cartões, gastos por categoria ou por mês, maiores despesas, estornos, padrões de consumo e a arquitetura MCP.",
      ),
      text(
        'Exemplos: "Qual o saldo da poupança?", "Quanto gastei com Uber?", "Maiores despesas de dezembro", "Como funciona o MCP?".',
      ),
    ],
  };
}

/** Motor determinístico: mesma pergunta, mesma resposta, sem rede. */
export function answerQuestion(question: string): Answer {
  const q = normalize(question).trim();
  if (!q) return helpAnswer("Escreva uma pergunta sobre suas finanças.");

  const months = monthsIn(q);
  const single = months.length === 1 ? months[0] : undefined;
  const scoped = single ? inMonth(single.key) : transactions;
  const scope = single ? single.label : "novembro e dezembro de 2026";

  if (/\bmcp\b|arquitetura|pluggy|agente|como (voce |isso )?funciona|fluxo/.test(q))
    return architectureAnswer();
  if (/por ?que|pq\b|explique|explica/.test(q) && /divida|cartao|fatura|credito|negativ/.test(q))
    return whyDebtAnswer();
  if (/cotacao|cambio|dolar|conversao|taxa de/.test(q)) return rateAnswer();

  const account = ACCOUNT_MATCHERS.find(([, re]) => re.test(q));
  if (account) {
    const a = accounts.find((x) => x.name === account[0]);
    if (a) return accountDetail(a);
  }

  if (/cartao|cartoes|limite|fatura/.test(q)) return cardsAnswer();
  if (/estorno|entrada|reembolso|recebi|devoluc/.test(q)) return inflowsAnswer(scoped, scope);
  if (/maior|\btop\b|mais cara|mais alta/.test(q)) return topExpensesAnswer(scoped, scope);
  if (/padrao|padroes|habito|recorren|consumo|perfil/.test(q)) return patternsAnswer();
  if (/compar|versus|\bvs\b|diferenca/.test(q) || months.length === 2) return compareAnswer();

  const category = CATEGORY_MATCHERS.find(([, re]) => re.test(q));
  if (category) return oneCategoryAnswer(category[0], scoped, scope);
  if (/categoria/.test(q)) return categoriesAnswer(scoped, scope);

  const merchants = [...new Set(transactions.map((t) => t.merchant_name ?? t.name))];
  for (const m of merchants) {
    const first = normalize(m).split(/[^a-z0-9']+/)[0] ?? "";
    if (first.length >= 3 && q.includes(first)) return merchantAnswer(first, m);
  }

  if (single) return monthAnswer(single.key, single.label);
  if (/consolid|patrimonio|liquido|todas as contas|saldo total|no total|ao todo/.test(q) && !/gast|despes/.test(q))
    return consolidatedAnswer();
  if (/gast|despes|saida|\bmes\b|meses|periodo/.test(q)) return totalsAnswer();
  if (/emprestimo|financiamento|divida|devo/.test(q))
    return groupAnswer("loan", "Seus empréstimos e financiamentos (saldo devedor):", "Total devido");
  if (/investiment|aposentadoria/.test(q))
    return groupAnswer("investment", "Suas contas de investimento:", "Total investido");
  if (/saldo|quanto tenho|dinheiro|conta|disponivel/.test(q)) return availableBalance();
  if (/^(oi|ola|bom dia|boa tarde|boa noite)\b|ajuda|help|o que voce/.test(q))
    return helpAnswer("Olá! Sou o consultor financeiro do FinSight.");

  return helpAnswer("Não encontrei essa informação nos dados do sandbox.");
}
