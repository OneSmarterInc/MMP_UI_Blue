import screens from "./screens.json";
const titles = {
  Adj40B: "Pension Adjudication 40B",
  Adj40C: "Pension Adjudication 40C",
  Adj40D: "Pension Adjudication 40D",
  BeneficiaryDetail: "Beneficiary Details",
  BeneficiarySearch: "Beneficiary Search",
  BenefitCalc: "Benefit Calculation",
  CreditDetail: "Pension Credit Details",
  History: "Pension History",
  HoursDetail: "Hours Detail",
  WageHistory: "Wage History",
  WorkHistory: "Work History",
  YearDetail: "Pension Year Details",
  CheckMenu: "Check Menu",
  CheckExtraction: "Check Extraction",
  CheckMasterDetail: "Check Master Details",
  CheckAlign: "Check Alignment",
  CheckPrint: "Print Checks",
  CheckPrintUpdate: "Check Printing Confirmation",
  CheckProofs: "Check Proofs",
  CheckRegisters: "Check Registers",
  CheckRegisterSUB: "Check Register",
  CheckReports: "Check Proofing Reports",
  CheckSearch: "Check Search",
  EFTNoticeSUB: "EFT Notice",
  PrenoteListSUB: "Prenote List",
  ProofBalancingSUB: "Proof Balancing",
  ProofListErrorsSUB: "Proof List Errors",
  ProofListSUB: "Proof List",
  VoidCheckListSUB: "Void Check List",
  DemandCheck: "Demand Check Entry",
  DemandED: "Demand Check Earnings and Deductions",
  DemandEDList: "Demand Check Totals",
  DemandList: "Demand Check Maintenance",
  DemandProofs: "Demand Check Proofs",
  NACheck: "Non-Adjudicated Check Build",
  EarnAndDedDtl: "Earnings and Deductions",
  EarnAndDedList: "Earnings and Deductions List",
  PaymentDetail: "Payment Details",
  PaymentDetailED: "Payment Earnings and Deductions",
  PaymentHistory: "Payment History",
  PaymentHistoryReportSUB: "Payment History Report",
  PaymentHistoryReports: "Payment History Reports",
  PaymentMethods: "Payment Methods",
  PaymentMethodsList: "Payment Methods List",
  PaymentSearch: "Payment Inquiry",
  ReportGenerator: "Pension Reporting",
  ReportsList: "Pension Reports",
  Select: "Pension Selection",
};
export type Id = keyof typeof titles;
export const routes = screens.map((screen) => {
  const id = screen.file as Id;
  if (!Object.hasOwn(titles, id))
    throw new Error("Missing pension screen: " + id);
  const slug =
    id === "CheckExtraction"
      ? "extraction"
      : id === "CheckRegisters"
        ? "registers"
        : id;
  return {
    ...screen,
    id,
    title: titles[id],
    heading: id.endsWith("SUB")
      ? titles[id]
      : id === "BeneficiarySearch"
        ? "Beneficiary Search"
        : screen.title,
    path: "/?screen=" + slug,
    report: id.endsWith("SUB"),
  };
});
export function route(id: Id) {
  return routes.find((r) => r.id === id)!;
}
