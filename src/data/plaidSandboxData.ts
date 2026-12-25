// Fonte de verdade determinística do app (snapshot fictício do sandbox da Plaid — First Platypus Bank).
// Não altere os valores: todas as respostas do chat e os painéis derivam daqui.

export type AccountType = "depository" | "credit" | "investment" | "loan";

export interface Account {
  name: string;
  type: AccountType;
  subtype: string;
  balances: {
    available: number | null;
    current: number;
    iso_currency_code: "USD";
    limit: number | null;
  };
}

export interface Transaction {
  date: string;
  name: string;
  merchant_name: string | null;
  amount: number;
  category: string[] | null;
}

/** Cotação fictícia declarada na interface: 1 USD = 5,80 BRL. */
export const USD_TO_BRL = 5.8;

export const accounts: Account[] = [
  { name: "Plaid Checking", type: "depository", subtype: "checking", balances: { available: 100, current: 110, iso_currency_code: "USD", limit: null } },
  { name: "Plaid Saving", type: "depository", subtype: "savings", balances: { available: 200, current: 210, iso_currency_code: "USD", limit: null } },
  { name: "Plaid CD", type: "depository", subtype: "cd", balances: { available: null, current: 1000, iso_currency_code: "USD", limit: null } },
  { name: "Plaid Credit Card", type: "credit", subtype: "credit card", balances: { available: null, current: 410, iso_currency_code: "USD", limit: 2000 } },
  { name: "Plaid Money Market", type: "depository", subtype: "money market", balances: { available: 43200, current: 43200, iso_currency_code: "USD", limit: null } },
  { name: "Plaid IRA", type: "investment", subtype: "ira", balances: { available: null, current: 320.76, iso_currency_code: "USD", limit: null } },
  { name: "Plaid 401k", type: "investment", subtype: "401k", balances: { available: null, current: 23631.98, iso_currency_code: "USD", limit: null } },
  { name: "Plaid Student Loan", type: "loan", subtype: "student", balances: { available: null, current: 65262, iso_currency_code: "USD", limit: null } },
  { name: "Plaid Mortgage", type: "loan", subtype: "mortgage", balances: { available: null, current: 56302.06, iso_currency_code: "USD", limit: null } },
  { name: "Plaid HSA", type: "depository", subtype: "hsa", balances: { available: 6009, current: 6009, iso_currency_code: "USD", limit: null } },
  { name: "Plaid Cash Management", type: "depository", subtype: "cash management", balances: { available: 12060, current: 12060, iso_currency_code: "USD", limit: null } },
  { name: "Plaid Auto Loan", type: "loan", subtype: "auto", balances: { available: null, current: 23211.33, iso_currency_code: "USD", limit: null } },
  { name: "Plaid Home Equity Line of Credit", type: "loan", subtype: "home equity", balances: { available: 47647.5, current: 13500.5, iso_currency_code: "USD", limit: 61148 } },
  { name: "Plaid Business Credit Card", type: "credit", subtype: "credit card", balances: { available: 4980, current: 5020, iso_currency_code: "USD", limit: 10000 } },
];

export const transactions: Transaction[] = [
  { date: "2026-12-25", name: "United Airlines", merchant_name: "United Airlines", amount: 500, category: ["Travel", "Airlines and Aviation Services"] },
  { date: "2026-12-23", name: "Uber 072515 SF**POOL**", merchant_name: "Uber", amount: 6.33, category: ["Travel", "Taxi"] },
  { date: "2026-12-20", name: "Tectra Inc", merchant_name: null, amount: 500, category: ["Food and Drink", "Restaurants"] },
  { date: "2026-12-19", name: "AUTOMATIC PAYMENT - THANK", merchant_name: null, amount: 2078.5, category: ["Payment"] },
  { date: "2026-12-19", name: "KFC", merchant_name: "KFC", amount: 500, category: ["Food and Drink", "Restaurants", "Fast Food"] },
  { date: "2026-12-19", name: "Madison Bicycle Shop", merchant_name: null, amount: 500, category: ["Shops", "Sporting Goods"] },
  { date: "2026-12-10", name: "CREDIT CARD 3333 PAYMENT *//", merchant_name: null, amount: 25, category: ["Payment", "Credit Card"] },
  { date: "2026-12-10", name: "Uber 063015 SF**POOL**", merchant_name: "Uber", amount: 5.4, category: ["Travel", "Taxi"] },
  { date: "2026-12-09", name: "ACH Electronic CreditGUSTO PAY 123456", merchant_name: null, amount: 5850, category: ["Transfer", "Debit"] },
  { date: "2026-12-09", name: "CD DEPOSIT .INITIAL.", merchant_name: null, amount: 1000, category: ["Transfer", "Deposit"] },
  { date: "2026-12-08", name: "Touchstone Climbing", merchant_name: null, amount: 78.5, category: ["Recreation", "Gyms and Fitness Centers"] },
  { date: "2026-12-08", name: "United Airlines", merchant_name: "United Airlines", amount: -500, category: ["Travel", "Airlines and Aviation Services"] },
  { date: "2026-12-07", name: "McDonald's", merchant_name: "McDonald's", amount: 12, category: ["Food and Drink", "Restaurants", "Fast Food"] },
  { date: "2026-12-07", name: "Starbucks", merchant_name: "Starbucks", amount: 4.33, category: ["Food and Drink", "Restaurants", "Coffee Shop"] },
  { date: "2026-12-06", name: "SparkFun", merchant_name: "FUN", amount: 89.4, category: ["Food and Drink", "Restaurants"] },
  { date: "2026-12-05", name: "INTRST PYMNT", merchant_name: null, amount: -4.22, category: ["Transfer", "Credit"] },
  { date: "2026-11-25", name: "United Airlines", merchant_name: "United Airlines", amount: 500, category: ["Travel", "Airlines and Aviation Services"] },
  { date: "2026-11-23", name: "Uber 072515 SF**POOL**", merchant_name: null, amount: 6.33, category: null },
  { date: "2026-11-20", name: "Tectra Inc", merchant_name: null, amount: 500, category: null },
  { date: "2026-11-19", name: "AUTOMATIC PAYMENT - THANK", merchant_name: null, amount: 2078.5, category: ["Payment", "Credit Card"] },
  { date: "2026-11-19", name: "KFC", merchant_name: null, amount: 500, category: ["Food and Drink", "Restaurants", "Fast Food"] },
  { date: "2026-11-19", name: "Madison Bicycle Shop", merchant_name: null, amount: 500, category: null },
  { date: "2026-11-10", name: "CREDIT CARD 3333 PAYMENT *//", merchant_name: null, amount: 25, category: ["Payment", "Credit Card"] },
  { date: "2026-11-10", name: "Uber 063015 SF**POOL**", merchant_name: null, amount: 5.4, category: null },
  { date: "2026-11-09", name: "ACH Electronic CreditGUSTO PAY 123456", merchant_name: null, amount: 5850, category: null },
];

export const plaidSandboxData = { accounts, transactions };
