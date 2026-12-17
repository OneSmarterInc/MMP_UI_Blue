import { useState } from "react";
import { Link } from "react-router-dom";
import { route } from "./routes";
import { Actions, Panel, Fields, Choices, Field, useWork } from "./forms";
import { Button, Dialog } from "./ui";
import { Records, Related } from "./records";
import { MenuPanel } from "./menu";
import { Audit, CheckValues } from "./demand";
function Methods() {
  const [bank, open] = useState(false);
  const { run, set, values } = useWork();
  const [before, remember] = useState(values);
  function cancel() {
    for (const name of [
      "Bank ID",
      "Bank name",
      "Address line 1",
      "Address line 2",
      "City",
      "ZIP code",
      "ZIP extension",
      "Routing number",
      "Status",
    ])
      set(name, before[name] || "");
    open(false);
  }
  return (
    <>
      <Panel title="Payment information">
        <Fields items="Effective date:date|End date:date|Gross amount:number|Tax:number|Net amount:number" />
      </Panel>
      <Panel title="Bank details">
        <div className="bankOptions">
          <Fields items="Account number:password|Partial EFT amount:number|Prenote date:date" />
          <Choices title="Allocation" options={["Remaining funds"]} />
        </div>
      </Panel>
      <Panel title="Current bank">
        <Fields items="Bank ID|Bank name|City:read|Status" />
      </Panel>
      <Audit />
      <Actions labels="Delete|Cancel|Review">
        <Button
          onClick={() => {
            remember(values);
            for (const k of [
              "Bank ID",
              "Bank name",
              "Address line 1",
              "Address line 2",
              "ZIP extension",
              "Routing number",
            ])
              set(k, "");
            open(true);
          }}
        >
          New Bank
        </Button>
      </Actions>
      {bank && (
        <Dialog title="New Bank" close={cancel}>
          <Fields items="Bank ID|Bank name|Address line 1|Address line 2|City|ZIP code|ZIP extension|Routing number|Status" />
          <div className="actions">
            <Button onClick={cancel}>Cancel</Button>
            <Button variant="primary" onClick={() => run("Save")}>
              Save
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
function History() {
  const [active, select] = useState(""),
    { set, run } = useWork();
  function clear() {
    select("");
    set("Activity date", "");
    set("Reissue", "");
  }
  return (
    <>
      <Records
        title="Recipient payments"
        onSelect={(r) => {
          select(r.key);
          for (const key of ["Check number", "Check code", "Check sequence"])
            set(key, r.cells[key] || "");
        }}
      />
      <Related ids={["PaymentDetail", "PaymentHistoryReports"]} />
      {active && (
        <Dialog title="Payment activity" close={clear}>
          <Fields items="Check number|Check code|Check sequence|Activity date:date" />
          <div className="fields">
            <Field label="Reissue" hint="Y or N" />
          </div>
          <div className="actions">
            <Button onClick={clear}>Cancel</Button>
            <Link
              className="btn"
              to={route("PaymentDetail").path}
              state={{ record: active }}
            >
              Payment Details
            </Link>
            <Button variant="primary" onClick={() => run("Submit", active)}>
              Submit
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
function Reports() {
  return (
    <>
      <MenuPanel
        title="Pension reports"
        half={false}
        entries={[
          ["Pension Check Registers", "CheckRegisters"],
          ["Pension Eligibility Lists", "ReportGenerator"],
          ["Pension Recipients List"],
          ["Pension Credit Statements"],
          ["Active 65+ Report"],
          ["Employer Pension Report"],
          ["Pension Payment History Report", "PaymentHistoryReports"],
          ["Pension Voided Check List Report", "VoidCheckListSUB"],
        ]}
      />
      <Actions labels="Close" />
    </>
  );
}
export const payments = {
  PaymentDetail: () => (
    <>
      <CheckValues history />
      <footer>
        <Related ids={["PaymentDetailED"]} />
        <Actions labels="Close|Edit" />
      </footer>
    </>
  ),
  PaymentDetailED: () => (
    <>
      <Panel title="Payment reference">
        <Fields items="Check number|Check code:read|Check date:read|Payment period:period" />
      </Panel>
      <Records title="Payment earnings and deductions" verb="" />
    </>
  ),
  PaymentHistory: History,
  PaymentHistoryReports: () => (
    <>
      <Panel title="Payment date range">
        <div className="filters">
          <Field label="From date" kind="date" />
          <Field label="To date" kind="date" />
          <Actions labels="Close|Print" />
        </div>
      </Panel>
      <Related ids={["PaymentHistoryReportSUB"]} />
    </>
  ),
  PaymentMethods: Methods,
  PaymentMethodsList: () => (
    <>
      <Records title="Payment methods" target="PaymentMethods" search />
      <Related ids={["PaymentMethods"]} />
    </>
  ),
  PaymentSearch: () => (
    <>
      <Records
        title="Find a payment"
        search
        recall
        exportable
        target="PaymentHistory"
      />
      <Related ids={["PaymentHistoryReports"]} />
    </>
  ),
  ReportGenerator: () => <Records title="Age groups" ages exportable verb="" />,
  ReportsList: Reports,
  Select: () => <Records title="Pension records" target="CheckMasterDetail" />,
};
