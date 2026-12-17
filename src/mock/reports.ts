import { route, type Id } from "../routes";
import type { Preview, Row } from "../services";
import {
  db,
  member,
  members,
  usd,
  removed,
  methodOf,
  monthStart,
  monthEnd,
  cents,
} from "./data";
import { payments, row, summary, table } from "./tables";
import { detail } from "./details";

export function preview(title: string, subtitle: string, rows: Row[]): Preview {
  return { title, subtitle, ...table(rows) };
}
export function report(page: Id, record?: string): Preview {
  const m = member(record);
  const title = route(page).title;
  const cycle =
    db.cycle + " · " + db.period.slice(0, 2) + "/" + db.period.slice(2);
  const batch = (rows: Row[]) => preview(title, cycle, rows);
  const settings = db.edits["register"] || {};
  switch (page) {
    case "CheckRegisterSUB": {
      const from = settings["From date"] || monthStart(),
        to = settings["To date"] || monthEnd();
      const source = settings["Check source"] || "Regular",
        method = settings["Payment type"] || "Both";
      const options = [
        from + " – " + to,
        source,
        method,
        settings.Format || "Detail",
        (settings.Copies || "1") + " copies",
        settings["AS400 output"] ? "AS400 preview" : "",
      ].filter(Boolean);
      const entries = members.flatMap((p) => {
        const rows = [
          {
            type: "Regular",
            date: db.run["Check date"] || monthStart(),
            check: Number(db.run["First check number"] || 850101) + p.i,
            method: methodOf(p),
            gross: p.gross,
            net: p.net,
          },
        ];
        if (!removed("DemandCheck", p.rpn)) {
          const d = detail("DemandCheck", p.rpn);
          rows.push({
            type: "Manual",
            date: d["Check date"],
            check: Number(d["Check number"]),
            method: "Check",
            gross: cents(d["Gross earnings"]),
            net: cents(d["Net check"]),
          });
        }
        return rows
          .filter(
            (r) =>
              r.date >= from &&
              r.date <= to &&
              (source === "Both" || source === r.type) &&
              (method === "Both" || method === r.method) &&
              (r.type !== "Regular" ||
                !db.run["Last check number"] ||
                r.check <= Number(db.run["Last check number"])),
          )
          .map((r) => ({ ...r, p }));
      });
      entries.sort((a, b) =>
        settings["Sort by"] === "Alphabetical"
          ? a.p.name.localeCompare(b.p.name)
          : settings["Sort by"] === "SSN"
            ? a.p.i - b.p.i
            : a.check - b.check,
      );
      const rows =
        settings.Format === "Summary"
          ? [...new Set(entries.map((x) => x.method))].map((method) => {
              const list = entries.filter((r) => r.method === method);
              return row(method, {
                Method: method,
                Payments: String(list.length),
                Gross: usd(list.reduce((a, b) => a + b.gross, 0)),
                Net: usd(list.reduce((a, b) => a + b.net, 0)),
              });
            })
          : entries.map((r) =>
              row(r.p.rpn + r.type, {
                "Check number": String(r.check),
                ...summary(r.p),
                Date: r.date,
                Source: r.type,
                Method: r.method,
                Gross: usd(r.gross),
                Net: usd(r.net),
              }),
            );
      return preview(title, options.join(" · "), rows);
    }
    case "EFTNoticeSUB":
      return batch(
        members
          .filter((p) => methodOf(p) === "EFT")
          .map((p) =>
            row(p.rpn, {
              ...summary(p),
              Bank: detail("PaymentMethods", p.rpn)["Bank name"],
              Account:
                "•••• " +
                detail("PaymentMethods", p.rpn)["Account number"].slice(-4),
              Deposit: usd(p.net),
            }),
          ),
      );
    case "PrenoteListSUB":
      return batch(
        members
          .filter((p) => methodOf(p) === "EFT" && p.i % 3 === 0)
          .map((p) =>
            row(p.rpn, {
              ...summary(p),
              Bank: detail("PaymentMethods", p.rpn)["Bank name"],
              Account:
                "•••• " +
                detail("PaymentMethods", p.rpn)["Account number"].slice(-4),
              Status: p.i ? "Verified" : "Pending",
            }),
          ),
      );
    case "ProofBalancingSUB":
      return batch(
        ["EFT", "Check"].map((Method) => {
          const group = members.filter((p) => methodOf(p) === Method);
          const total = group.reduce((a, p) => a + p.gross, 0),
            net = group.reduce((a, p) => a + p.net, 0);
          return row(Method, {
            Method,
            Payments: String(group.length),
            Gross: usd(total),
            Deductions: usd(total - net),
            Net: usd(net),
          });
        }),
      );
    case "ProofListErrorsSUB":
      return batch([
        row("1", {
          ...summary(members[0]),
          Issue: "Prenote pending",
          Status: "Open",
        }),
        row("2", {
          ...summary(members[5]),
          Issue: "Review mailing address",
          Status: "In review",
        }),
      ]);
    case "ProofListSUB":
      return batch(
        members.map((p) =>
          row(p.rpn, {
            ...summary(p),
            Gross: usd(p.gross),
            Federal: usd(p.fed),
            State: usd(p.local),
            Medical: usd(p.medical),
            Net: usd(p.net),
          }),
        ),
      );
    case "VoidCheckListSUB":
      return batch(
        members
          .filter((p) => p.i % 4 === 1)
          .map((p) =>
            row(p.rpn, {
              ...summary(p),
              "Voided check": String(p.check - 1200),
              Amount: usd(p.net),
              Reason: p.i === 1 ? "Returned mail" : "Damaged stock",
            }),
          ),
      );
    case "PaymentHistoryReportSUB": {
      const from = db.range["From date"],
        to = db.range["To date"];
      return preview(
        title,
        m.name + " · " + from + " – " + to,
        payments(m).filter(
          (r) => (!from || r.cells.Date >= from) && (!to || r.cells.Date <= to),
        ),
      );
    }
    default:
      throw Error("Unknown report");
  }
}
export function special(title: string): Preview {
  if (
    title === "Generate Demand Proof Lists" ||
    title === "Print / Generate Demand Checks"
  )
    return preview(
      title,
      "Demand checks",
      members
        .filter((p) => !removed("DemandCheck", p.rpn))
        .map((p) => {
          const d = detail("DemandCheck", p.rpn);
          return row(p.rpn, {
            ...summary(p),
            Check: d["Check number"],
            Status: d["Change status"],
            Net: d["Net check"],
          });
        }),
    );
  const people =
    title === "Active 65+ Report"
      ? members.filter((p) => p.i % 3 === 2)
      : members;
  return preview(
    title,
    "Maritime Pension",
    people.map((p) => {
      let columns: Record<string, string>;
      switch (title) {
        case "Pension Credit Statements":
          columns = {
            Employer: p.employer,
            Credits: "27.50",
            Vesting: "27.50",
          };
          break;
        case "Employer Pension Report":
          columns = { Employer: p.employer, Vessel: p.vessel, Plan: p.plan };
          break;
        case "Pension Eligibility Lists":
          columns = { Vesting: "27.50", Effective: "2025-01-01" };
          break;
        default:
          columns = { Plan: p.plan, City: p.city, Benefit: usd(p.gross) };
      }
      return row(p.rpn, { ...summary(p), ...columns });
    }),
  );
}
