import { useState } from "react";
import { Actions, Panel, Field, Fields, useWork } from "./forms";
import { Button, Dialog } from "./ui";
import { Records, Related } from "./records";
function Quote() {
  return (
    <>
      <Panel title="Retirement and beneficiary">
        <Fields
          layout="six"
          items="Plan:read|Retirement date:date|First payment date:date|Spouse date of birth:date|Beneficiary ID|Disability pension:check"
        />
      </Panel>
      <Panel title="Service credits" half>
        <Fields items="Reciprocal credits:number|Past credits:number|Future credits:number|Total pension credits:number|Vesting credits:number" />
      </Panel>
      <Panel title="Wage adjustments" half>
        <div className="scroll">
          <table className="wages">
            <thead>
              <tr>
                <th>Year</th>
                <th>Wage</th>
                <th>Credit</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5].map((n) => (
                <tr key={n}>
                  {["Year", "Wage", "Credit"].map((key) => (
                    <td key={key}>
                      <Field label={key + " " + n} kind="number" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Actions labels="Cancel|Quote|Adjudication">
        <Add />
      </Actions>
      <Related ids={["BeneficiarySearch", "Adj40C", "Adj40D", "BenefitCalc"]} />
    </>
  );
}
function Add() {
  const { run } = useWork();
  return (
    <Button onClick={() => run("Add Beneficiary")}>Add Beneficiary</Button>
  );
}
function Options() {
  const [docs, open] = useState("");
  return (
    <>
      <Records title="Benefit forms" onSelect={(r) => open(r.key)} />
      {docs && (
        <Dialog title="Related documents" close={() => open("")}>
          <Records context={docs} title="Documents" target="Adj40D" />
          <Button onClick={() => open("")}>Close</Button>
        </Dialog>
      )}
      <footer>
        <Related ids={["Adj40D"]} />
        <Actions labels="Close" />
      </footer>
    </>
  );
}
function Amounts() {
  const [late, open] = useState(false);
  return (
    <>
      <Panel title="Benefit calculation">
        <Fields items="Type|Form|Future benefit:number|Other benefit:number|Unadjusted benefit:number|QDRO reduction:number|Early reduction:number|Joint and survivor reduction:number|Member benefit:number|Survivor benefit:number|Early factor:number|Joint and survivor factor:number|Late factor:number" />
      </Panel>
      <Actions labels="Cancel">
        <Button onClick={() => open(true)}>Late Adjustment Details</Button>
      </Actions>
      {late && (
        <Dialog title="Late adjustment details" close={() => open(false)}>
          <Fields items="Benefit at normal retirement age:number|Calculated amount:number|Benefit at pension start date:number|Selected value:number" />
          <Button onClick={() => open(false)}>Close</Button>
        </Dialog>
      )}
    </>
  );
}
function Beneficiary() {
  return (
    <>
      <Panel title="Beneficiary information">
        <Fields items="Beneficiary ID|SSN:password|Name|Date of birth:date|Date of death:date|Death code|Medicare|Pension status code|ID|Member status at death" />
      </Panel>
      <Panel title="Address and contact">
        <Fields
          layout="contact"
          items="Address line 1|Address line 2|Address line 3|City|State:select|ZIP code|ZIP extension|Phone|Fax|Alternate phone|Email"
        />
      </Panel>
      <Actions labels="Delete|Cancel|Save" />
    </>
  );
}
function Search() {
  const [picker, show] = useState("");
  return (
    <>
      <Records
        title="Member search"
        search
        recall
        beneficiaries
        onSelect={(r) => show(r.key)}
      />
      {picker && (
        <Dialog title="Linked beneficiaries" close={() => show("")}>
          <Records
            context={picker}
            title="Beneficiaries"
            target="BeneficiaryDetail"
          />
          <div className="actions">
            <Button onClick={() => show("")}>Cancel</Button>
            <AddRecord member={picker} />
          </div>
        </Dialog>
      )}
      <Related ids={["BeneficiaryDetail"]} />
    </>
  );
}
function AddRecord({ member }: { member: string }) {
  const { run } = useWork();
  return <Button onClick={() => run("Add", member)}>Add</Button>;
}
function Credit() {
  const [picker, open] = useState(""),
    { set } = useWork();
  return (
    <>
      <Panel title="Service record">
        <Fields items="Year ending:date|Employer|Vessel|Local|Record type:select" />
        <div className="actions">
          <Button onClick={() => open("Employer")}>Find Employer</Button>
          <Button onClick={() => open("Vessel")}>Find Vessel</Button>
        </div>
      </Panel>
      <Panel title="Hours, credits and wages">
        <Fields items="Tanker hours:number|Dry cargo hours:number|Vesting credits:number|Pension credits:number|Base wages:number|COLA wages:number|School days:number|Pension days:number|Vesting days:number" />
      </Panel>
      <Actions labels="Delete|Cancel|Save" />
      {picker && (
        <Dialog title={"Choose " + picker.toLowerCase()} close={() => open("")}>
          <Records
            search
            title={picker + " name"}
            onSelect={(r) => {
              set(picker, r.key);
              open("");
            }}
          />
          <Button onClick={() => open("")}>Cancel</Button>
        </Dialog>
      )}
    </>
  );
}
function Hours() {
  return (
    <>
      <Panel title="Contribution">
        <Fields items="Component|Contribution rate:number|Payment amount:number|Receipt date:date|Deposit date:date|Entry date:date|Type code|Type description|Unit|Member employer" />
      </Panel>
      <Panel title="Transaction">
        <Fields items="Transaction|Adjustment reason|Activity code|Activity description|Activity date:date|Reciprocal transaction|Vesting flag|Credit update|Purchase date:date|Units purchased:number" />
      </Panel>
      <Actions labels="Close" />
    </>
  );
}
export const benefits = {
  Adj40B: Quote,
  Adj40C: Options,
  Adj40D: Amounts,
  BeneficiaryDetail: Beneficiary,
  BeneficiarySearch: Search,
  CreditDetail: Credit,
  HoursDetail: Hours,
  BenefitCalc: () => <Records title="Benefit calculations" target="Adj40D" />,
  History: () => (
    <>
      <Records title="Pension history" target="YearDetail" />
      <footer>
        <Related ids={["CreditDetail", "YearDetail"]} />
        <Actions labels="Edit" />
      </footer>
    </>
  ),
  WageHistory: () => (
    <Records title="Wages" verb="Edit" target="CreditDetail" />
  ),
  WorkHistory: () => (
    <>
      <Records title="Work records" target="HoursDetail" exportable />
      <Related ids={["HoursDetail"]} />
    </>
  ),
  YearDetail: () => (
    <>
      <Records title="Credits" verb="Edit" target="CreditDetail" />
      <Records title="Work history" target="HoursDetail" />
    </>
  ),
};
