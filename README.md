# FinSight MCP — Consultor Financeiro Pessoal

Assistente financeiro conversacional desenvolvido para o desafio **Bradesco & DIO Bootcamp: AI from Zero to Practice**, aplicando o **Model Context Protocol (MCP)** para conectar agentes de IA à documentação oficial de Open Finance da **Pluggy** e a dados bancários fictícios extraídos do **Sandbox da Plaid**.

- **Aplicação Publicada (Live App):** [https://lovable.app](https://lovable.app)
- **Repositório:** [https://github.com/jeanbbraga1998-arch/mcp-financial-assistant](https://github.com/jeanbbraga1998-arch/mcp-financial-assistant)

> **Aviso de Dados Fictícios:** Todos os saldos, contas, limites de cartão e transações exibidos nesta aplicação são estritamente fictícios, extraídos do ambiente **Plaid Sandbox** (*First Platypus Bank*) exclusivamente para fins educacionais e de demonstração. Nenhuma credencial ou chave de API está exposta no código-fonte.

---

## 1. Onde o Cliente Está e Como o Assistente Responde

- **Contexto do Produto:** O cliente já está dentro da interface de um **aplicativo de banco digital**, utilizando um consultor financeiro em formato de chat para tomar decisões rápidas sobre caixa, faturas de cartão e padrões de consumo.
- **O que o Assistente Responde (em pt-BR):**
  - **Saldos e Contas:** Consulta saldo disponível e saldo atual de contas correntes (*Plaid Checking*), poupança (*Plaid Saving*), investimentos (*IRA*, *401k*) e empréstimos.
  - **Cartões de Crédito e Limites:** Calcula o limite disponível (`limit - current`) e a fatura em aberto do *Plaid Credit Card* e do *Plaid Business Credit Card*, explicando a regra contábil da Plaid em que o saldo positivo de um cartão representa dívida/fatura utilizada.
  - **Análise de Gastos:** Consolida despesas por categoria (*Food and Drink*, *Travel*, *Payment*, *Transfer*, *Shops*, *Recreation*), por estabelecimento e por período (Novembro/2026 vs. Dezembro/2026), diferenciando saídas (`amount > 0`) de entradas/estornos (`amount < 0`).
- **Origem de Cada Dado:**
  - **Conhecimento de Domínio e Arquitetura Open Finance:** Consultado via servidor MCP remoto da **Pluggy** (`https://mcp.pluggy.ai/mcp`), esclarecendo conceitos como *Item*, conectores e fluxos de consentimento.
  - **Dados Bancários Simulados:** Extraídos do endpoint Sandbox da **Plaid** (`/sandbox/public_token/create`, `/item/public_token/exchange`, `/accounts/balance/get` e `/transactions/get`) para a instituição fictícia `ins_109508` (*First Platypus Bank*) e estruturados localmente em `src/data/plaidSandboxData.ts` (Etapa 1 — execução determinística sem exposição de chaves no frontend).

---

## 2. Configuração dos Servidores MCP (Pluggy e Plaid)

Para reproduzir o ambiente de extração e consulta via agente compatível com MCP (como Google Antigravity, Cursor ou Codex), utilize a configuração abaixo em `mcp_config.json` (substituindo pelas suas credenciais de **Sandbox** da Plaid, sem nunca versionar chaves no Git):

```json
{
  "mcpServers": {
    "pluggy-docs": {
      "serverUrl": "https://mcp.pluggy.ai/mcp"
    },
    "plaid": {
      "command": "uvx",
      "args": ["--with", "plaid-python", "mcp-server-plaid"],
      "env": {
        "PLAID_CLIENT_ID": "<SEU_PLAID_CLIENT_ID>",
        "PLAID_SECRET": "<SEU_PLAID_SANDBOX_SECRET>",
        "PLAID_ENV": "sandbox"
      }
    }
  }
}
```

### Fluxo de Uma Pergunta até a Resposta
1. **Pergunta do Usuário:** Ex.: *"Quanto ainda tenho de limite no cartão?"* ou *"Qual é o meu saldo?"*
2. **Interpretação Semântica:** O motor do assistente identifica a intenção (consulta de crédito vs. depósito) e aplica as regras de sinal da Plaid (`amount > 0` = saída; `type === "credit"` → `current` = fatura atual).
3. **Cálculo e Conversão:** Os valores originais em **USD** são somados e convertidos em tempo real para **BRL** usando a cotação fictícia declarada (`1 USD = R$ 5,80`).
4. **Resposta Estruturada:** O assistente retorna a síntese objetiva em português acompanhada de tabela detalhada.

---

## 3. Especificação (OpenSpec) e Ajustes no Lovable

A interface e o motor conversacional foram gerados no **Lovable** a partir de uma especificação estruturada no formato **OpenSpec** contendo:
- Banner superior fixo alertando sobre o ambiente **Sandbox** e dados fictícios;
- Painel lateral (**Resumo Rápido**) exibindo conta corrente (*Plaid Checking*), cartões de crédito e totais gastos no período;
- Motor local determinístico em TypeScript (`src/data/plaidSandboxData.ts`) garantindo respostas instantâneas, offline e auditáveis;
- Chips de perguntas sugeridas para validação imediata dos cenários de saldo, limite, categorias, comparativo mensal e regra de dívida no cartão.

**Ajustes realizados após a exportação:**
- Visibilidade do repositório configurada como **Public**, descrição técnica adicionada na seção *About* e substituição do template inicial pelo presente `README.md` com evidências reais.

---

## 4. Melhoria Implementada

Como evolução sobre o escopo base do desafio, foram implementadas **duas melhorias práticas**:
1. **Exibição Bimonetária Simultânea (USD + BRL):** Todos os cards do painel lateral e todas as respostas do chat exibem o valor original em dólar americano (`US$`) junto ao equivalente convertido em real (`R$`), com a taxa fictícia (`1 USD = R$ 5,80`) declarada explicitamente na interface.
2. **Análise Analítica por Categoria e Período:** Suporte a consultas comparativas entre meses (Novembro/2026 vs. Dezembro/2026), agrupamento por categoria principal e explicação didática sobre contabilidade de cartões de crédito.

---

## 5. Evidências de Funcionamento

### Conversa no Web App Publicado (FinSight MCP)
![Conversa no FinSight MCP](docs/app-chat-preview.png)

### Tabelas de Padrões de Gasto Extraídas do Sandbox da Plaid

**1. Gastos por Categoria Principal**
![Gastos por Categoria](docs/tabela-1-categorias.png)

**2. Gastos por Estabelecimento / Descrição**
![Gastos por Estabelecimento](docs/tabela-2-estabelecimentos.png)

**3. Gastos por Mês**
![Gastos por Mês](docs/tabela-3-mensal.png)

---

## Como Executar Localmente

```bash
git clone https://github.com
cd mcp-financial-assistant
npm install
npm run dev
```
