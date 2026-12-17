import { useState } from "react";
import { Actions, Fields, Panel, useWork } from "./forms";
import { Button, Dialog } from "./ui";
import { Records, Related } from "./records";
import { Cycle } from "./checks";
export function Audit() {
  return (
    <Panel title="Record history">
      <Fields read items="Created date|Created by|Updated date|Updated by" />
    </Panel>
  );
}
export function CheckValues({ read = false }: { read?: boolean }) {
  return (
    <>
      <Panel title="Check information">
        <Fields
          read={read}
          items={
            "Payment period:period|Check number|Check code|Check date:date|Check status|Status description:read|Status date:date|Change status:select|" +
            (read
              ? "Check code description|Tax year"
              : "Check sequence|Generate tax record:check")
          }
        />
      </Panel>
      <Panel title="Payment classification">
        <Fields
          read={read}
          items="Check type|Check type description:read|Payment type|Payment type description:read|Plan code|Plan description:read|Type code|Type description:read|Form code|Form description:read"
        />
      </Panel>
      <Panel title="Earnings, taxes and deductions">
        <Fields
          read={read}
          items="Gross earnings:number|Tax exclusion:number|Federal taxable gross:number|State taxable gross:number|City taxable gross:number|Federal tax:number|State tax:number|Medical deduction:number|Miscellaneous deductions:number|Net check:read"
        />
      </Panel>
    </>
  );
}
function DemandEntry() {
  const [retro, open] = useState(false),
    { values, set } = useWork();
  const [draft, change] = useState(["", ""]);
  return (
    <>
      <CheckValues />
      <footer>
        <Related ids={["DemandEDList"]} />
        <Actions labels="Delete|Cancel|Edit|Calc|Save">
          <Button
            onClick={() => {
              change([values.from || "", values.to || ""]);
              open(true);
            }}
          >
            Retro dates
          </Button>
        </Actions>
      </footer>
      {retro && (
        <Dialog title="Retroactive dates" close={() => open(false)}>
          <div className="fields">
            {["From", "To"].map((key, i) => (
              <label className="field" key={key}>
                {key}
                <input
                  type="date"
                  value={draft[i]}
                  onChange={(e) =>
                    change(draft.map((v, j) => (i === j ? e.target.value : v)))
                  }
                />
              </label>
            ))}
          </div>
          <div className="actions">
            <Button onClick={() => open(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                set("from", draft[0]);
                set("to", draft[1]);
                open(false);
              }}
            >
              OK
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
function Detail() {
  const demand = useWork().id === "DemandED";
  return (
    <>
      <Panel title="Earning or deduction">
        <Fields
          items={
            (demand
              ? "Check sequence|"
              : "Effective date:date|End date:date|") +
            "Earning or deduction code:select|Detail sequence|Amount:number"
          }
        />
        <Fields
          layout="taxFlags"
          items="Federal taxable:check|State taxable:check|City taxable:check"
        />
      </Panel>
      {!demand && <Audit />}
      <Actions labels="Delete|Cancel|Review" />
    </>
  );
}
function Totals() {
  const demand = useWork().id === "DemandEDList";
  return (
    <>
      <Panel title="Totals">
        <Fields
          items={
            (demand ? "" : "As of date:date|") +
            "Earnings:read|Deductions:read|Gross amount:read"
          }
        />
      </Panel>
      <Records
        refresh
        title="Earnings and deductions"
        target={demand ? "DemandED" : "EarnAndDedDtl"}
      />
      {demand && (
        <footer>
          <Related ids={["DemandCheck", "DemandList"]} />
          <Actions labels="Close" />
        </footer>
      )}
    </>
  );
}
export const demand = {
  DemandCheck: DemandEntry,
  DemandED: Detail,
  DemandEDList: Totals,
  DemandList: () => (
    <>
      <Records title="Demand checks" target="DemandCheck" search />
      <Related ids={["DemandCheck", "DemandProofs", "CheckMenu"]} />
    </>
  ),
  DemandProofs: Cycle,
  NACheck: () => (
    <Records title="Member search" search beneficiaries target="DemandCheck" />
  ),
  EarnAndDedDtl: Detail,
  EarnAndDedList: Totals,
};
