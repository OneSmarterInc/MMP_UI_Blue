import type { Id } from "../routes";
import type { Row, Result, Values } from "../services";
import {
  db,
  member,
  members,
  removed,
  pad,
  usd,
  employers,
  vessels,
  lineItems,
  hours,
  type Member,
} from "./data";
import { detail } from "./details";

export function row(key: string, cells: Values): Row {
  return { key, cells };
}
export function table(rows: Row[], filters: Values = {}): Result {
  const terms = (filters.Search || "").toLowerCase().trim().split(/\s+/);
  return {
    columns: Object.keys(rows[0]?.cells ?? {}),
    rows: rows.filter((r) => {
      const text = (
        r.key +
        " " +
        Object.values(r.cells).join(" ")
      ).toLowerCase();
      return (
        terms.every((t) => text.includes(t)) &&
        (!filters["Tax year"] ||
          !r.cells["Tax year"] ||
          filters["Tax year"] === r.cells["Tax year"])
      );
    }),
  };
}
export function beneficiaries(m: Member) {
  const prefix = "BeneficiaryDetail:" + m.rpn + "/bene/";
  const keys = new Set([
    m.rpn + "/bene/1",
    ...Object.keys(db.edits)
      .filter((k) => k.startsWith(prefix))
      .map((k) => k.split(":")[1]),
  ]);
  return [...keys]
    .filter((k) => !removed("BeneficiaryDetail", k))
    .map((k) => {
      const d = detail("BeneficiaryDetail", k);
      return row(k, {
        "Beneficiary ID": d["Beneficiary ID"],
        Name: d.Name,
        "Date of birth": d["Date of birth"] || "—",
        City: d.City || "—",
      });
    });
}
export const summary = (m: Member) => ({ RPN: m.rpn, Name: m.name });
export const payments = (m: Member) =>
  Array.from({ length: 12 }, (_, i) => {
    const k = m.rpn + "/pay/" + (12 - i),
      v = detail("PaymentDetail", k);
    return row(k, {
      "Check number": v["Check number"],
      "Check code": v["Check code"],
      "Check sequence": "1",
      Date: v["Check date"],
      Method: v["Payment type"],
      Net: usd(m.net),
      Status: v["Check status"],
    });
  });
export function query(
  id: Id,
  grid: string,
  filters: Values = {},
  record?: string,
): Result {
  const m = member(record),
    key = m.rpn;
  const years = ["2024", "2023", "2022", "2021", "2020"];
  const cat = (r: Row[]) => table(r, filters);
  switch (id) {
    case "Adj40C":
      return grid === "Documents"
        ? cat(
            ["Election form", "Benefit statement", "Consent form"].map((a, i) =>
              row((record || key) + "/document/" + i, {
                Document: a,
                Version: "2025.0" + (i + 1),
                Status: i === 2 ? "Requested" : "Available",
              }),
            ),
          )
        : cat(
            ["Joint and survivor", "Single life", "Guaranteed period"].map(
              (Form, i) =>
                row(key + "/form/" + i, {
                  Form,
                  Plan: m.plan,
                  Effective: "2025-01-01",
                  Status: i === 0 ? "Selected" : "Alternative",
                }),
            ),
          );
    case "BenefitCalc":
      return cat(
        ["Past service", "Future service", "Reciprocal service"].map(
          (Source, i) =>
            row(key + "/form/0/source/" + i, {
              Source,
              Credits: ["9.50", "16.00", "2.00"][i],
              Amount: usd([54000, m.gross - 56000, 18000][i]),
            }),
        ),
      );
    case "BeneficiarySearch":
    case "NACheck":
      if (grid === "Beneficiaries") return cat(beneficiaries(m));
      return cat(
        members
          .filter((p) => id !== "NACheck" || !removed("DemandCheck", p.rpn))
          .flatMap((p) => [
            row(p.rpn, {
              ...summary(p),
              SSN: "000-00-" + (3101 + p.i),
              Type: "Member",
              City: p.city,
              State: p.state,
            }),
            ...(filters.hideBeneficiaries === "true"
              ? []
              : beneficiaries(p).map((b) =>
                  row(b.key, {
                    RPN: p.rpn,
                    SSN: "000-00-" + (6101 + p.i),
                    Name: b.cells.Name,
                    Type: "Beneficiary",
                    City: b.cells.City,
                    State: p.state,
                  }),
                )),
          ]),
      );
    case "CheckMasterDetail":
      return cat(beneficiaries(m));
    case "CreditDetail":
      return cat(
        (grid === "Vessel name" ? vessels : employers).map((name, i) =>
          row(name, {
            Name: name,
            Port: ["Seattle", "Baltimore", "Houston", "Norfolk"][i],
          }),
        ),
      );
    case "History":
    case "WageHistory":
    case "YearDetail":
    case "WorkHistory": {
      const y = record?.split("/")[2] || years[0];
      if (id === "WorkHistory" || grid === "Work history")
        return cat(
          Array.from({ length: 12 }, (_, j) => {
            const n = y + "-" + pad(12 - j);
            return row(key + "/work/" + n, {
              Date: n + "-21",
              Employer: m.employer,
              Vessel: m.vessel,
              Hours: String(hours(n)),
              Contribution: usd(hours(n) * 1250),
            });
          }),
        );
      return cat(
        (id === "YearDetail" ? [y] : years).flatMap((Year) => {
          const rec = key + "/year/" + Year;
          if (removed("CreditDetail", rec)) return [];
          const d = detail("CreditDetail", rec);
          return [
            row(rec, {
              Year,
              Employer: d.Employer,
              Vessel: d.Vessel,
              Wages: usd(Math.round(Number(d["Base wages"]) * 100)),
              Credits: d["Pension credits"],
            }),
          ];
        }),
      );
    }
    case "CheckSearch":
      return cat(
        members
          .filter((p) => !removed("CheckMasterDetail", p.rpn))
          .map((p) => {
            const d = detail("CheckMasterDetail", p.rpn);
            return row(p.rpn, {
              ...summary(p),
              "Check number": String(p.check),
              Effective: d["Pension effective date"],
              Benefit: usd(p.gross),
            });
          }),
      );
    case "DemandList":
      return cat(
        members
          .filter((p) => !removed("DemandCheck", p.rpn))
          .map((p) => {
            const d = detail("DemandCheck", p.rpn);
            return row(p.rpn, {
              ...summary(p),
              "Check number": d["Check number"],
              Period: d["Payment period"],
              Gross: d["Gross earnings"],
              Status: d["Change status"],
            });
          }),
      );
    case "PaymentDetailED":
    case "DemandEDList":
    case "EarnAndDedList": {
      const demand = id === "DemandEDList",
        page = demand ? "DemandED" : "EarnAndDedDtl";
      return cat(
        lineItems(m, demand).flatMap((_, j) => {
          const k = key + "/" + (demand ? "ded" : "ed") + "/" + j;
          if (removed(page, k)) return [];
          const d = detail(page, k);
          return [
            row(k, {
              Sequence: d["Detail sequence"],
              Description: d["Earning or deduction code"],
              Type: j ? "Deduction" : "Earning",
              Amount: d.Amount,
            }),
          ];
        }),
      );
    }
    case "PaymentSearch":
      return cat(
        members.map((p) =>
          row(p.rpn, {
            ...summary(p),
            "Check number": String(p.check),
            "Payment date": "2026-12-01",
            Method: p.method,
            Net: usd(p.net),
          }),
        ),
      );
    case "PaymentHistory":
      return cat(payments(m));
    case "PaymentMethodsList":
      return cat(
        members
          .filter((p) => !removed("PaymentMethods", p.rpn))
          .map((p) => {
            const d = detail("PaymentMethods", p.rpn);
            return row(p.rpn, {
              ...summary(p),
              Effective: d["Effective date"],
              Method: d["Account number"] ? "EFT" : "Check",
              Bank: d["Account number"] ? d["Bank name"] : "—",
              Account: d["Account number"]
                ? "•••• " + d["Account number"].slice(-4)
                : "—",
            });
          }),
      );
    case "ReportGenerator": {
      const age = filters.age || "65";
      return cat(
        members
          .filter((p) => ["60", "62", "65"][p.i % 3] === age)
          .map((p) =>
            row(p.rpn, {
              ...summary(p),
              Age: age,
              Birthday:
                Number(filters.Value || 2026) -
                Number(age) +
                "-" +
                p.dob.slice(5),
              City: p.city,
            }),
          ),
      );
    }
    case "Select":
      return cat(
        members
          .filter((p) => !removed("CheckMasterDetail", p.rpn))
          .map((p) =>
            row(p.rpn, {
              ...summary(p),
              Plan: p.plan,
              Effective: "2025-01-01",
              Status: "Active",
            }),
          ),
      );
    default:
      throw Error("Missing fixture for " + id);
  }
}
