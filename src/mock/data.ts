import type { Id } from "../routes";
import type { Values } from "../services";

// Fixed fictional cohort. All currency values are sample amounts in cents.
// Tax and benefit examples are presets, not implementations of pension rules.
const cohort: [string, string, string, string, number, number, number][] = [
  ["Eleanor Hayes", "Martin", "Baltimore", "MD", 328450, 29400, 10600],
  ["Marcus Reed", "Elaine", "Norfolk", "VA", 289000, 21500, 8200],
  ["Priya Nair", "Vikram", "Seattle", "WA", 421575, 47500, 0],
  ["Samuel Ortiz", "Lucia", "Tampa", "FL", 354200, 36800, 0],
  ["Audrey Walsh", "Noah", "Boston", "MA", 260080, 18200, 7500],
  ["Calvin Brooks", "Iris", "Newark", "NJ", 374525, 36500, 12500],
  ["Sofia Lin", "Henry", "Portland", "OR", 310800, 26000, 11200],
  ["Warren Bell", "Faye", "Savannah", "GA", 298000, 22150, 8400],
  ["Lila Bennett", "Jon", "Oakland", "CA", 467075, 49000, 15600],
  ["Ravi Shah", "Anita", "Houston", "TX", 334900, 31100, 0],
  ["Nora Ellis", "Gavin", "Mobile", "AL", 286500, 20750, 7100],
  ["Oliver Park", "Jane", "Tacoma", "WA", 391360, 41200, 0],
  ["Grace Sullivan", "James", "Charleston", "SC", 325725, 27000, 9450],
  ["Amir Wilson", "Layla", "San Diego", "CA", 420000, 46100, 14000],
  ["Diana Vega", "Carlos", "Miami", "FL", 374680, 35700, 0],
  ["Leon Foster", "Maya", "New York", "NY", 447200, 49200, 17200],
  ["Helen James", "Scott", "Galveston", "TX", 299450, 24300, 0],
  ["Gordon Blake", "Molly", "New Orleans", "LA", 386720, 39800, 12350],
];
export const money = (n: number) => (n / 100).toFixed(2);
export const usd = (n: number) =>
  (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const pad = (n: number) => String(n).padStart(2, "0");
// Monthly sample timecards add up to the 1,800 hours in the annual detail.
export const hours = (date: string) =>
  [144, 136, 160, 152, 168, 144, 160, 152, 128, 168, 144, 144][
    Number(date.slice(-2)) - 1
  ];
export const employers = [
  "North Sound Marine",
  "Harborline Transit",
  "Bluewater Freight",
  "Tideway Shipping",
];
export const vessels = [
  "MV Meridian Bay",
  "MV Alder Point",
  "MV Cape Meadow",
  "MV Silver Estuary",
];
export const banks = [
  "Harbor Demo Credit Union",
  "North Jetty Sample Bank",
  "Bayview Test Savings",
];
export const members = cohort.map(
  ([name, spouse, city, state, gross, fed, local], i) => ({
    i,
    name,
    spouse: spouse + " " + name.split(" ")[1],
    city,
    state,
    gross,
    fed,
    local,
    medical: 8500,
    net: gross - fed - local - 8500,
    rpn: String(710241 + i),
    bene: "B" + (46018 + i),
    account: String(4051 + i * 17),
    method: i % 4 === 1 ? "Check" : "EFT",
    bank: banks[i % banks.length],
    employer: employers[i % 4],
    vessel: vessels[i % 4],
    dob: 1955 + (i % 6) + "-" + pad((i % 12) + 1) + "-" + pad((i % 20) + 5),

    check: 850101 + i,
    plan: "Maritime Pension",
  }),
);
export type Member = (typeof members)[number];
export const options: Record<string, string[]> = {
  "Record type": ["Regular", "Reciprocal", "Adjustment"],
  "Change status": ["Pending", "Approved", "Held", "Voided", "Confirmed"],
  "Earning or deduction code": [
    "Pension benefit",
    "Federal withholding",
    "State withholding",
    "Medical premium",
    "Retroactive benefit",
    "Other deduction",
  ],
  State: [...new Set(members.map((m) => m.state))].sort(),
};
type Store = {
  current: string;
  edits: Record<string, Values | null>;
  log: string[];
  period: string;
  cycle: string;
  run: Values;
  range: Values;
};
const storageKey = "mmp.screens.demo.v2";
const initial = (): Store => ({
  current: members[0].rpn,
  edits: {},
  log: [],
  period: "122026",
  cycle: "Regular",
  run: {},
  range: { "From date": "2026-01-01", "To date": "2026-12-31" },
});
function read(): Store {
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (saved) return JSON.parse(saved);
  } catch {
    /* Private browser session */
  }
  return initial();
}
export let db = read();
export function persist(event?: string) {
  if (event) db.log = [event, ...db.log].slice(0, 25);
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(db));
  } catch {
    /* In-memory fallback */
  }
}
export function reset() {
  db = initial();
  persist();
}
export function member(record?: string) {
  const rpn = (record || db.current).split("/")[0];
  return members.find((m) => m.rpn === rpn) ?? members[0];
}
export const rowKey = (page: Id, record: string) => page + ":" + record;
export const removed = (page: Id, record: string) =>
  db.edits[rowKey(page, record)] === null;
export function context(page: Id, record?: string) {
  const m = member(record);
  const [_, tag, n] = (record || "").split("/");
  const scope: Partial<Record<Id, [string, string]>> = {
    PaymentDetail: ["pay", "12"],
    PaymentDetailED: ["pay", "12"],
    BeneficiaryDetail: ["bene", "1"],
    EarnAndDedDtl: ["ed", "0"],
    DemandED: ["ded", "0"],
    YearDetail: ["year", "2024"],
    CreditDetail: ["year", "2024"],
    HoursDetail: ["work", "2024-12"],
    Adj40D: ["form", "0"],
  };
  const group = scope[page];
  const key = group
    ? m.rpn + "/" + group[0] + "/" + (tag === group[0] && n ? n : group[1])
    : m.rpn;
  const labels: Partial<Record<Id, string>> = {
    CheckMenu:
      db.cycle + " · " + db.period.slice(0, 2) + "/" + db.period.slice(2),
    CheckAlign: "Check stock · 850101 – 850118",
    ReportsList: "Maritime Pension · " + members.length + " recipients",
    CheckExtraction: "Maritime Pension",
    CheckPrint: "Harbor Office · Tray 2",
    CheckProofs: "Maritime Pension",
    CheckRegisters: "Maritime Pension",
    CheckPrintUpdate:
      "Checks " +
      (db.run["First check number"] || "850101") +
      " – " +
      (db.run["Last check number"] || "850118"),
    CheckReports: "Maritime Pension",
    DemandProofs: "Maritime Pension",
  };
  const global = [
    "CheckRegisterSUB",
    "EFTNoticeSUB",
    "PrenoteListSUB",
    "ProofBalancingSUB",
    "ProofListErrorsSUB",
    "ProofListSUB",
    "VoidCheckListSUB",
    "PaymentSearch",
    "BeneficiarySearch",
    "CheckSearch",
    "Select",
    "NACheck",
    "ReportGenerator",
    "DemandList",
    "PaymentMethodsList",
  ];
  return {
    key,
    label:
      labels[page] ??
      (global.includes(page) ? "Maritime Pension" : m.name + " · " + m.rpn),
  };
}
export function payment(m: Member, month = 12, demand = false): Values {
  const date = "2026-" + pad(month) + "-01";
  const gross = demand ? 48500 + m.i * 500 : m.gross,
    fed = demand ? 4000 : m.fed,
    state = demand ? 0 : m.local,
    med = demand ? 0 : m.medical;
  const status = demand ? ["Pending", "Approved", "Held"][m.i % 3] : "Issued";
  return {
    "Check number": String(
      demand ? 920310 + m.i : m.check - (12 - month) * 100,
    ),
    "Check code": demand ? "D" : "R",
    "Check code description": demand ? "Demand" : "Regular",
    "Check sequence": "1",
    "Check date": date,
    "Payment period": pad(month) + "2026",
    "Check status": status,
    "Status description": status,
    "Status date": date,
    "Change status": demand ? status : "",
    "Generate tax record": "yes",
    "Check type": demand ? "D" : "R",
    "Check type description": demand ? "Demand" : "Regular",
    "Payment type": demand ? "Check" : m.method,
    "Payment type description":
      demand || m.method === "Check" ? "Paper check" : "Direct deposit",
    "Plan code": "MP",
    "Plan description": m.plan,
    "Type code": "NR",
    "Type description": "Normal retirement",
    "Form code": "JS",
    "Form description": "Joint and survivor",
    "Tax year": "2026",
    "Gross earnings": money(gross),
    "Tax exclusion": "0.00",
    "Federal taxable gross": money(gross),
    "State taxable gross": money(gross),
    "City taxable gross": "0.00",
    "Federal tax": money(fed),
    "State tax": money(state),
    "Medical deduction": money(med),
    "Miscellaneous deductions": "0.00",
    "Net check": money(gross - fed - state - med),
    from: "2026-10-01",
    to: "2026-11-30",
  };
}
export const demandAmounts = [
  "Gross earnings",
  "Federal tax",
  "State tax",
  "Medical deduction",
  "Miscellaneous deductions",
] as const;
export function lineItems(m: Member, demand: boolean) {
  if (demand) {
    const d = db.edits[rowKey("DemandCheck", m.rpn)] ?? payment(m, 12, true);
    const codes = [
      "Retroactive benefit",
      "Federal withholding",
      "State withholding",
      "Medical premium",
      "Other deduction",
    ];
    return demandAmounts.map((k, i) => [codes[i], d[k]]);
  }
  return [
    ["Pension benefit", money(m.gross)],
    ["Federal withholding", money(m.fed)],
    ["State withholding", money(m.local)],
    ["Medical premium", money(m.medical)],
  ];
}

export const cents = (value: string) => Math.round(Number(value || 0) * 100);
export function recalc(v: Values) {
  const gross = cents(v["Gross earnings"]);
  const deductions = [
    "Federal tax",
    "State tax",
    "Medical deduction",
    "Miscellaneous deductions",
  ].reduce((n, k) => n + cents(v[k]), 0);
  return { ...v, "Net check": money(gross - deductions) };
}
export function monthStart() {
  return db.period.slice(2) + "-" + db.period.slice(0, 2) + "-01";
}
export function monthEnd() {
  return new Date(Date.UTC(+db.period.slice(2), +db.period.slice(0, 2), 0))
    .toISOString()
    .slice(0, 10);
}
export function methodOf(m: Member) {
  const saved = db.edits[rowKey("PaymentMethods", m.rpn)];
  return saved === undefined
    ? m.method
    : saved?.["Account number"]
      ? "EFT"
      : "Check";
}
