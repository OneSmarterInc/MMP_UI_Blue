import type { Id } from "./routes";

// Option order from APSS-PENSION MODULE OPTIONS.xlsx.
export const pensionOptions = [
  {
    title: "Contribution & work history",
    options: [
      ["1.1", "HoursDetail"],
      ["1.2", "WageHistory"],
      ["1.3", "WorkHistory"],
    ],
  },
  {
    title: "Benefits & history",
    options: [
      ["2.1", "BenefitCalc"],
      ["2.2", "CreditDetail"],
      ["2.3", "History"],
      ["2.4", "YearDetail"],
    ],
  },
  {
    title: "Adjudication",
    options: [
      ["3.1", "Adj40B"],
      ["3.2", "Adj40C"],
      ["3.3", "Adj40D"],
    ],
  },
  {
    title: "Pension master & beneficiaries",
    options: [
      ["4.1", "CheckMasterDetail"],
      ["4.2", "BeneficiarySearch"],
      ["4.3", "BeneficiaryDetail"],
    ],
  },
  {
    title: "Check processing & reports",
    options: [
      ["5.1", "CheckMenu"],
      ["5.2", "CheckExtraction"],
      ["5.3", "CheckProofs"],
      ["5.4", "CheckAlign"],
      ["5.5", "CheckPrint"],
      ["5.6", "CheckPrintUpdate"],
      ["5.7", "CheckRegisterSUB"],
      ["5.8", "CheckRegisters"],
      ["5.9", "CheckReports"],
      ["5.10", "CheckSearch"],
      ["5.11", "PrenoteListSUB"],
      ["5.12", "ProofBalancingSUB"],
      ["5.13", "ProofListErrorsSUB"],
      ["5.14", "ProofListSUB"],
      ["5.15", "ReportGenerator"],
      ["5.16", "ReportsList"],
      ["5.17", "Select"],
      ["5.18", "VoidCheckListSUB"],
    ],
  },
  {
    title: "Payments",
    options: [
      ["6.1", "PaymentHistory"],
      ["6.2", "PaymentDetail"],
      ["6.3", "PaymentDetailED"],
      ["6.4", "PaymentHistoryReports"],
      ["6.5", "PaymentHistoryReportSUB"],
      ["6.6", "PaymentMethods"],
      ["6.7", "PaymentMethodsList"],
      ["6.8", "PaymentSearch"],
    ],
  },
  {
    title: "Demand checks",
    options: [
      ["7.1", "DemandCheck"],
      ["7.2", "DemandProofs"],
      ["7.3", "DemandList"],
      ["7.4", "DemandEDList"],
      ["7.5", "DemandED"],
      ["7.6", "EFTNoticeSUB"],
      ["7.7", "EarnAndDedDtl"],
      ["7.8", "EarnAndDedList"],
      ["7.9", "NACheck"],
    ],
  },
] as const satisfies readonly {
  title: string;
  options: readonly (readonly [number: string, id: Id])[];
}[];
