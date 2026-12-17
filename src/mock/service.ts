import { route, type Id } from "../routes";
import type { PensionService, Outcome, Values } from "../services";
import {
  context,
  db,
  member,
  members,
  options,
  persist,
  reset,
  rowKey,
  usd,
  cents,
  money,
  recalc,
  demandAmounts,
  removed,
} from "./data";
import { detail } from "./details";
import { query, row } from "./tables";
import { report, special, preview } from "./reports";

const parent: Partial<Record<Id, Id>> = {
  PaymentMethods: "PaymentMethodsList",
  BeneficiaryDetail: "BeneficiarySearch",
  CreditDetail: "History",
  CheckMasterDetail: "CheckSearch",
  DemandCheck: "DemandList",
  DemandED: "DemandEDList",
  EarnAndDedDtl: "EarnAndDedList",
};
const output: Record<string, Id> = {
  "Print Proof Lists": "ProofListSUB",
  "Proof List": "ProofListSUB",
  "Balancing Report": "ProofBalancingSUB",
  "Error Report": "ProofListErrorsSUB",
  "Generate Prenotes": "PrenoteListSUB",
  "Generate Positive Pay for Void Checks": "VoidCheckListSUB",
};
const print: Partial<Record<Id, Id>> = {
  CheckRegisters: "CheckRegisterSUB",
  CheckReports: "ProofListSUB",
  PaymentHistoryReports: "PaymentHistoryReportSUB",
};
const flag = (value?: string) => (value ?? "").trim().toLowerCase();
const yes = (value?: string) => /^(y|yes)$/.test(flag(value));
const validFlag = (value?: string) => /^(y(es)?|n(o)?)?$/.test(flag(value));

function command(
  page: Id,
  action: string,
  v: Values,
  record?: string,
): Outcome {
  const { key } = context(page, record),
    m = member(key);
  const slot = rowKey(page, key);
  const finish = (result: Outcome) => {
    persist(route(page).title + " · " + action);
    return result;
  };

  const error = (message: string) => ({ message });
  const amount = (n: string) => /^\d{1,10}(\.\d{1,2})?$/.test(n);
  const validPeriod = (n: string) => /^(0[1-9]|1[012])20\d{2}$/.test(n);
  // Both editor views address the same fictional demand check.
  function updateDemandLine(value: string) {
    const parentKey = rowKey("DemandCheck", m.rpn);
    const parent = detail("DemandCheck", m.rpn);
    const field = demandAmounts[Number(key.split("/")[2])];
    parent[field] = value;
    db.edits[parentKey] = recalc(parent);
  }
  if (action === "Delete") {
    if (page === "DemandED") updateDemandLine("0.00");
    db.edits[slot] = null;
    return finish({
      message: "Record removed from this demo session.",
      deleted: true,
      next: parent[page],
      record: m.rpn,
    });
  }
  if (action === "Add" || action === "Add Beneficiary")
    return {
      next: "BeneficiaryDetail",
      record: m.rpn + "/bene/" + String(Date.now()).slice(-9),
    };
  if (page === "DemandCheck" && action === "Edit")
    return { next: "DemandEDList", record: key };
  if (page === "DemandCheck" && (action === "Calc" || action === "Save")) {
    if (!validPeriod(v["Payment period"]))
      return error("Use MMYYYY for the payment period, for example 122026.");
    for (const k of [
      "Gross earnings",
      "Federal tax",
      "State tax",
      "Tax exclusion",
      "Medical deduction",
      "Miscellaneous deductions",
      "Federal taxable gross",
      "State taxable gross",
      "City taxable gross",
    ]) {
      if (!amount(v[k]))
        return error("Enter a nonnegative amount for " + k + ".");
    }
    if (!v["Check date"] || !/^\d+$/.test(v["Check number"]))
      return error("Enter a check date and a numeric check number.");
    if (v.from && v.to && v.from > v.to)
      return error(
        "The retroactive end date must be on or after its start date.",
      );
    v = recalc(v);
    if (Number(v["Net check"]) < 0)
      return error("Deductions exceed gross earnings.");
    if (action === "Calc")
      return finish({
        message:
          "Net check " +
          usd(cents(v["Net check"])) +
          " after entered deductions. Save to keep these changes.",
        values: v,
      });
  }
  if (action === "Save" || action === "Review") {
    let data = { ...v };
    if (page === "BeneficiaryDetail") {
      if (!v.Name?.trim() || !v["Beneficiary ID"]?.trim())
        return error("Enter a beneficiary name and ID.");
      if (v.Email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.Email))
        return error("Enter a valid email address.");
      if (
        v["Date of death"] &&
        v["Date of birth"] &&
        v["Date of death"] < v["Date of birth"]
      )
        return error("Check the dates of birth and death.");
    }
    if (page === "CreditDetail" && !amount(v["Base wages"]))
      return error("Enter valid base wages.");
    if (page === "CheckMasterDetail" && !amount(v["Unadjusted amount"]))
      return error("Enter a valid unadjusted amount.");
    if (page === "DemandCheck") {
      if (!v["Change status"]) return error("Select a check status.");
      data["Check status"] = data["Status description"] = v["Change status"];
      demandAmounts.forEach((field, i) => {
        const key = rowKey("DemandED", m.rpn + "/ded/" + i);
        if (db.edits[key] || cents(data[field]))
          db.edits[key] = { ...db.edits[key], Amount: data[field] };
      });
    }
    if (page === "DemandED" || page === "EarnAndDedDtl") {
      if (!amount(v.Amount) || !v["Earning or deduction code"])
        return error("Select a code and enter a valid amount.");
      if (v["End date"] && v["End date"] < v["Effective date"])
        return error("Check the effective and end dates.");
    }
    if (page === "PaymentMethods") {
      if (action === "Save") {
        if (!v["Bank ID"]?.trim() || !v["Bank name"]?.trim())
          return error("Enter a bank name and ID.");
        if (!/^\d{9}$/.test(v["Routing number"]))
          return error("Enter a nine-digit fictional routing number.");
      }
      if (!amount(v["Partial EFT amount"]))
        return error("Enter a valid EFT amount.");
      if (v["End date"] && v["End date"] < v["Effective date"])
        return error("Check the effective and end dates.");
    }
    if (page === "DemandED") {
      if (removed("DemandCheck", m.rpn))
        return error(
          "The related demand check has been removed. Restore demo records to continue.",
        );
      updateDemandLine(data.Amount);
    }
    if ("Updated date" in data) {
      data["Updated date"] = new Date().toISOString().slice(0, 10);
      data["Updated by"] = "Demo operator";
    }
    db.edits[slot] = data;
    return finish({
      message: "Changes saved in this demo session.",
      values: data,
      next: parent[page],
      record: m.rpn,
    });
  }
  if (page === "Adj40B") {
    if (
      !v["Retirement date"] ||
      !v["First payment date"] ||
      v["Retirement date"] > v["First payment date"]
    )
      return error("The first payment must be on or after retirement.");
    const credits = ["Reciprocal credits", "Past credits", "Future credits"];
    if (credits.some((k) => !amount(v[k])))
      return error("Enter nonnegative service credits.");
    const total = credits.reduce((sum, k) => sum + cents(v[k]), 0);
    db.edits[slot] = { ...v, "Total pension credits": money(total) };
    return finish({
      message:
        "Sample monthly benefit for " +
        m.name +
        " is " +
        usd(m.gross) +
        ". This is a preset quote for testing.",
      values: db.edits[slot]!,
      next: action === "Quote" ? "Adj40D" : "Adj40C",
    });
  }
  if (page === "PaymentHistory") {
    if (
      !v["Activity date"] ||
      v["Activity date"] < detail("PaymentDetail", record)["Check date"]
    )
      return error("Enter an activity date on or after the payment date.");
    if (!validFlag(v.Reissue)) return error("Enter Y or N for Reissue.");
    const target = rowKey("PaymentDetail", record || key);
    const status = yes(v.Reissue) ? "Reissue requested" : "Reviewed";
    db.edits[target] = {
      ...db.edits[target],
      "Check status": status,
      "Status description": status,
      "Status date": v["Activity date"],
    };
    return finish({
      message: "Payment activity saved for check " + v["Check number"] + ".",
      next: "PaymentDetail",
      record,
    });
  }
  if (
    page === "CheckMasterDetail" &&
    ["Supplemental", "Death Benefit", "Retro"].includes(action)
  ) {
    return finish({
      message:
        "Open the sample " +
        action.toLowerCase() +
        " demand check for " +
        m.name +
        ".",
      next: "DemandCheck",
      record: key,
    });
  }
  if (
    ["CheckExtraction", "CheckProofs", "CheckReports", "DemandProofs"].includes(
      page,
    )
  ) {
    if (!validPeriod(v["Payment period"]))
      return error("Use MMYYYY for the payment period, for example 122026.");
    if (page === "CheckExtraction" && !validFlag(v["Print AS400 proof lists"]))
      return error("Enter Y or N for Print AS400 Proof Lists.");
    if (db.period !== v["Payment period"] || db.cycle !== v["Check type"]) {
      db.run = {};
      delete db.edits.register;
      delete db.edits.confirmation;
    }
    db.period = v["Payment period"];
    db.cycle = v["Check type"];
    db.edits[slot] = {
      "Print AS400 proof lists": v["Print AS400 proof lists"] || "",
    };
  }
  if (page === "CheckExtraction" && action.includes("Extract")) {
    const result =
      db.cycle +
      " extraction staged for " +
      db.period.slice(0, 2) +
      "/" +
      db.period.slice(2);
    db.run.stage = action === "Extract" ? "Extracted" : "Batch staged";
    return finish({
      message:
        result +
        ". " +
        members.length +
        " sample recipients. No checks issued.",
      values: {
        Message: db.run.stage + " · " + members.length + " recipients",
      },
      next: "CheckProofs",
      preview: yes(v["Print AS400 proof lists"])
        ? report("ProofListSUB")
        : undefined,
    });
  }
  if (page === "CheckAlign") {
    db.run.aligned = "Yes";
    return finish({
      message: "Alignment preview only. No printer was contacted.",
      next: "CheckPrint",
      preview: preview("Check stock", "Harbor Office · Tray 2", [
        row("sample", {
          Position: "Top",
          Offset: "0.00 in",
          Reference: "VOID • " + v["First check number"],
          Status: "Aligned",
        }),
      ]),
    });
  }
  if (page === "CheckPrint") {
    const from = v["First check number"],
      to = v["Last check number"];
    if (
      !/^\d{1,10}$/.test(from) ||
      !/^\d{1,10}$/.test(to) ||
      +from > +to ||
      !v["Check date"]
    )
      return error("Enter a valid check number range and check date.");
    db.run = { ...db.run, ...v, stage: "Print staged" };
    delete db.edits.confirmation;
    delete db.edits.register;
    return finish({
      message:
        "Simulated print range " +
        from +
        " – " +
        to +
        ". No printer was contacted.",
      next: "CheckPrintUpdate",
    });
  }
  if (page === "CheckMenu" && action === "Confirm Checks")
    return { next: "CheckPrintUpdate" };
  if (page === "CheckPrintUpdate") {
    const choice = v["Did the checks print successfully?"];
    if (!choice) return error("Choose Yes or No to continue.");
    if (!/^[1-9]\d?$/.test(v.Copies)) return error("Enter 1 to 99 copies.");
    db.edits.confirmation = { ...v };
    db.run.stage = choice === "Yes" ? "Confirmed" : "Retry requested";
    if (choice === "Yes")
      db.edits.register = { Copies: v.Copies, Format: v["Report format"] };
    return finish({
      message:
        choice === "Yes"
          ? "Print confirmation recorded for this session."
          : "Print marked for retry.",
      next: choice === "Yes" ? "CheckRegisters" : "CheckPrint",
    });
  }
  if (page === "PaymentHistoryReports" || page === "CheckRegisters") {
    if (!v["From date"] || !v["To date"] || v["From date"] > v["To date"])
      return error("Enter a valid date range with the start date first.");
    if (page === "PaymentHistoryReports") db.range = { ...v };
    else {
      if (!/^[1-9]\d?$/.test(v.Copies)) return error("Enter 1 to 99 copies.");
      if (!validFlag(v["AS400 output"]))
        return error("Enter Y or N for AS400.");
      db.edits.register = {
        ...v,
        "AS400 output": yes(v["AS400 output"]) ? "yes" : "",
      };
    }
  }
  if (page === "DemandProofs" || action === "Print / Generate Demand Checks") {
    if (page === "CheckMenu") db.run.demand = "Generated";
    return finish({
      preview: special(
        page === "DemandProofs" ? "Generate Demand Proof Lists" : action,
      ),
      next: page === "DemandProofs" ? "CheckMenu" : undefined,
    });
  }
  if (action === "Confirm Demand Checks") {
    let count = 0;
    for (const p of members) {
      if (removed("DemandCheck", p.rpn)) continue;
      const d = detail("DemandCheck", p.rpn);
      if (d["Change status"] !== "Approved") continue;
      const slot = rowKey("DemandCheck", p.rpn);
      db.edits[slot] = {
        ...d,
        "Check status": "Confirmed",
        "Status description": "Confirmed",
        "Change status": "Confirmed",
      };
      count++;
    }
    db.run.demand = "Confirmed";
    return finish({
      message:
        count + " approved demand checks confirmed in this demo session.",
      next: "DemandList",
    });
  }
  const destination = action === "Print" ? print[page] : output[action];
  if (destination) return finish({ next: destination });
  if (page === "ReportsList") return finish({ preview: special(action) });
  if (page === "PaymentDetail" && action === "Edit")
    return { next: "PaymentHistory" };
  if (page === "History" && action === "Edit") return { next: "CreditDetail" };
  throw Error("No demo handler for " + page + " / " + action);
}
export const demoService: PensionService = {
  demo: {
    reset,
    history: () => db.log,
    context,
    recipients: members.map(({ name, rpn }) => ({ name, rpn })),
    current: () => db.current,
    choose(rpn) {
      db.current = member(rpn).rpn;
      persist();
    },
  },
  options,
  async detail(page, record) {
    const m = member(record);
    if (db.current !== m.rpn) {
      db.current = m.rpn;
      persist();
    }
    return detail(page, record);
  },
  async query(page, grid, filters, record) {
    return query(page, grid, filters, record);
  },
  async command(page, action, values, record) {
    if (removed(page, context(page, record).key))
      return {
        message: "This record has been removed. Reset the demo to restore it.",
      };
    return command(page, action, values, record);
  },
  async report(page, record) {
    return report(page, record);
  },
};
