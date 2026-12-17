import { useState } from "react";
import { Panel, Actions, Choices, Fields, Field, useWork } from "./forms";
import { Records, Related } from "./records";
import { Button, Dialog } from "./ui";
import { MenuPanel } from "./menu";
function CheckMenu() {
  return (
    <>
      <MenuPanel
        title="Scheduled disbursements"
        entries={[
          ["Check Extraction", "CheckExtraction"],
          ["Generate Proof Lists", "CheckProofs"],
          ["Print / Generate Checks", "CheckPrint"],
          ["Confirm Checks", undefined, "Confirm the scheduled checks?"],
          ["Print Check Registers", "CheckRegisters"],
          [
            "Generate Prenotes",
            undefined,
            "Generate prenotes for the selected run?",
          ],
          ["Reprint EFT Change Notices", "EFTNoticeSUB"],
        ]}
      />
      <MenuPanel
        title="Demand checks and voids"
        entries={[
          ["Maintain Demand Checks", "DemandList"],
          ["Generate Demand Proof Lists", "DemandProofs"],
          ["Print / Generate Demand Checks"],
          ["Confirm Demand Checks", undefined, "Confirm the demand checks?"],
          [
            "Generate Positive Pay for Void Checks",
            undefined,
            "Generate positive pay for void checks?",
          ],
        ]}
      />
      <footer>
        <Related
          ids={["CheckPrintUpdate", "PrenoteListSUB", "VoidCheckListSUB"]}
        />
        <Actions labels="Close" />
      </footer>
    </>
  );
}
export function Cycle() {
  const { id } = useWork(),
    extract = id === "CheckExtraction",
    proof = id === "CheckProofs";
  const [testing, test] = useState(false);
  return (
    <>
      <Panel title="Payment cycle">
        <div className="optionRow">
          <Choices
            title="Check type"
            options={["Regular", "Mid-Month", "Bonus"]}
          />
          <Field label="Payment Period" name="Payment period" kind="period" />
          <Field label="Plan" />
          {!proof && <Field label="Message" />}
          {extract && (
            <Field
              label="Print AS400 Proof Lists"
              name="Print AS400 proof lists"
              hint="Y or N"
            />
          )}
        </div>
        {testing && (
          <p className="runStatus" role="status">
            Testing progress indicator…
          </p>
        )}
      </Panel>
      <Actions
        labels={
          extract
            ? "Cancel|Print Proof Lists|Batch Extract|Extract"
            : proof
              ? "Close|Error Report|Balancing Report|Proof List"
              : "Cancel|Print"
        }
      >
        {extract && (
          <Button
            disabled={testing}
            onClick={() => {
              test(true);
              setTimeout(() => test(false), 1600);
            }}
          >
            Test Indicator
          </Button>
        )}
      </Actions>
      {proof && (
        <Related
          ids={[
            "ProofListSUB",
            "ProofBalancingSUB",
            "ProofListErrorsSUB",
            "CheckPrint",
          ]}
        />
      )}
      {extract && <Related ids={["CheckMenu", "CheckProofs"]} />}
    </>
  );
}
function Master() {
  const [dialog, open] = useState(""),
    { run } = useWork();
  function close() {
    open("");
  }
  return (
    <>
      <Panel title="Pension and payments">
        <Fields
          layout="six"
          items="RPN|Pension effective date:date|Award date:date|Last check date:read|Payments to date:read|Pension paid to date:read|Guarantee period|Guarantee date:date|Suspension date:date|Reinstatement date:date|Termination date:date|Beneficiary ID"
        />
      </Panel>
      <Panel title="Benefits and reductions">
        <Fields items="Tax exclusion amount:number|Exclusion expiration date:date|Unadjusted amount:number|Reductions:number|Current benefit:number|Last amount:read|Beneficiary effective date:date" />
        <div className="actions">
          {[
            "Reduction Details",
            "Beneficiaries",
            "Supplemental",
            "Death Benefit",
            "Retro",
          ].map((s) => (
            <Button key={s} onClick={() => open(s)}>
              {s}
            </Button>
          ))}
        </div>
      </Panel>
      <Actions labels="Delete|Cancel|Review" />
      {dialog && (
        <Dialog title={dialog} close={close}>
          {dialog === "Reduction Details" ? (
            <>
              <Fields items="Early retirement factor|Early reduction amount|Joint and survivor reduction|Lump sum reduction|Lump sum percentage|QDRO reduction|Social Security benefit|Social Security age" />
              <Button onClick={close}>Close</Button>
            </>
          ) : dialog === "Beneficiaries" ? (
            <>
              <Records title="Beneficiary list" target="BeneficiaryDetail" />
              <div className="actions">
                <Button onClick={close}>Cancel</Button>
                <Button
                  onClick={() => {
                    close();
                    run("Add");
                  }}
                >
                  Add
                </Button>
              </div>
            </>
          ) : (
            <>
              <p>Continue with {dialog}?</p>
              <div className="actions">
                <Button onClick={close}>No</Button>
                <Button
                  onClick={() => {
                    close();
                    run(dialog);
                  }}
                >
                  Yes
                </Button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
function Registers() {
  return (
    <>
      <Panel title="Register options">
        <div className="optionRow">
          <Field label="From Check Date" name="From date" kind="date" />
          <Field label="To Check Date" name="To date" kind="date" />
          <Field label="Number of Copies" name="Copies" kind="number" />
          <Field label="AS400" name="AS400 output" hint="Y or N" />
        </div>
        <div className="registerChoices">
          <Choices
            title="Check source"
            options={["Regular", "Manual", "Both"]}
          />
          <Choices title="Payment type" options={["Both", "EFT", "Check"]} />
          <Choices title="Sort by" options={["Check", "Alphabetical", "SSN"]} />
          <Choices title="Format" options={["Detail", "Summary"]} />
        </div>
      </Panel>
      <footer>
        <Related ids={["CheckRegisterSUB", "CheckMenu"]} />
        <Actions labels="Cancel|Print" />
      </footer>
    </>
  );
}
export const checks = {
  CheckMenu,
  CheckExtraction: Cycle,
  CheckProofs: Cycle,
  CheckReports: Cycle,
  CheckRegisters: Registers,
  CheckMasterDetail: Master,
  CheckAlign: () => (
    <Panel title="Check stock">
      <Fields read items="First check number|Last check number|Check date" />
      <p>Preview the alignment on the test check stock.</p>
      <Actions labels="Close|Align" />
    </Panel>
  ),
  CheckPrint: () => (
    <>
      <Panel title="Print range">
        <Fields items="Plan|First check number|Check date:date|Last check number" />
      </Panel>
      <footer>
        <Related ids={["CheckAlign", "CheckPrintUpdate"]} />
        <Actions labels="Cancel|Print" />
      </footer>
    </>
  ),
  CheckPrintUpdate: () => (
    <>
      <Panel title="Printing result">
        <div className="optionRow">
          <Choices
            title="Did the checks print successfully?"
            options={["Yes", "No"]}
          />
          <Field label="Copies" kind="number" />
          <Choices title="Report format" options={["Summary", "Detail"]} />
        </div>
      </Panel>
      <Actions labels="Submit" />
    </>
  ),
  CheckSearch: () => (
    <Records title="Find a check" search recall target="CheckMasterDetail" />
  ),
};
