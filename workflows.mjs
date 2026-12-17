import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function verify({
  page,
  go,
  base,
  main,
  rows,
  btn,
  press,
  dialog,
  accept,
  find,
  input,
  click,
}) {
  const select = async (i = 0) =>
    rows.nth(i).getByRole("button").first().click();
  const text = async (t) =>
    page.getByText(t, { exact: true }).first().waitFor();
  const name = async (t) =>
    page.getByRole("heading", { name: t, exact: true }).first().waitFor();
  await go("CheckMenu");
  assert.equal(
    await page
      .getByRole("button", { name: /^(All screens|Find a screen)$/i })
      .count(),
    0,
  );
  const sidebar = page.getByRole("navigation", { name: "Pension screens" });
  const groups = sidebar.locator("button[aria-expanded]");
  const destinations = new Set();
  for (const group of await groups.all()) {
    if ((await group.getAttribute("aria-expanded")) === "false")
      await group.click();
    for (const link of await sidebar.getByRole("link").all()) {
      destinations.add(await link.getAttribute("href"));
    }
  }
  assert.equal(destinations.size, 48);
  await sidebar
    .getByRole("button", { name: "Check processing & reports" })
    .click();
  await sidebar
    .getByRole("link", { name: "Check Registers", exact: true })
    .click();
  await input("From Check Date").waitFor();
  await page.goBack();
  await name("Pension Check Menu");
  await press("Select");
  await input("Payment Period").fill("132026");
  await press("Extract");
  await dialog.getByText(/MMYYYY/).waitFor();
  await accept("OK");
  await input("Mid-Month").check();
  await input("Payment Period").fill("102026");
  await press("Batch Extract");
  await dialog.getByText(/Mid-Month extraction staged/).waitFor();
  await accept("Check Proofs");
  assert.ok(await input("Mid-Month").isChecked());
  await press("Proof List");
  await text("Mid-Month · 10/2026 · Sample report");
  await rows.first().waitFor();
  await go("CheckPrint");
  assert.equal(await input("Check date").inputValue(), "2026-10-01");
  await press("Print");
  await accept("Check Printing Confirmation");
  await input("No").check();
  await press("Submit");
  await accept("Print Checks");
  await press("Print");
  await accept("Check Printing Confirmation");
  await input("Yes").check();
  await press("Submit");
  await accept("Check Registers");
  await input("Detail").check();
  await main.locator('input[name="Payment type"][value="EFT"]').check();
  await press("Print");
  await rows.first().waitFor();
  assert.match(await rows.first().innerText(), /EFT/);
  await go("ReportGenerator");
  await press("Clear List");
  assert.ok(await btn("Export").isDisabled());
  await press("AGE 62");
  await rows.first().waitFor();
  assert.ok(await btn("Export").isEnabled());
  console.log(
    "Check run, validation, proofs, retry, print confirmation, registers and reporting passed.",
  );
  await go("PaymentSearch");
  await press("Next page");
  assert.equal(await rows.count(), 8);
  await find("Nair");
  await find("Reed");
  await press("Recall Previous");
  await text("Priya Nair");
  await press("Recall Next");
  await text("Marcus Reed");
  const dl = page.waitForEvent("download");
  await press("Export");
  const csv = await readFile(await (await dl).path(), "utf8");
  assert.ok(csv.includes("Marcus Reed") && !csv.includes("Priya Nair"));
  await select(0);
  await text("2026-11-01");
  await select(1);
  await input("Activity date").fill("2026-11-04");
  assert.equal(await input("Reissue").isEditable(), true);
  await input("Reissue").fill("Y");
  await accept("Submit");
  await accept("Payment Details");
  assert.equal(await input("Check number").inputValue(), "850002");
  assert.equal(await input("Check status").inputValue(), "Reissue requested");
  await go("PaymentHistoryReports");
  await input("From date").fill("2026-11-01");
  await input("To date").fill("2026-11-30");
  await press("Print");
  await text("Reissue requested");
  assert.equal(await rows.count(), 1);
  await go("PaymentMethodsList");
  await find("Hayes");
  await select();
  await press("New Bank");
  await input("Bank ID").last().fill("TEST-17");
  await input("Bank name").last().fill("Sample Savings");
  await input("Routing number").fill("000000191");
  await accept("Save");
  await accept("Payment Methods List");
  await text("Sample Savings");
  console.log(
    "Search recall, pagination, CSV export, payment activity, filters and bank updates passed.",
  );
  await go("BeneficiarySearch");
  await find("Eleanor");
  await select();
  await text("Martin Hayes");
  await accept("Add");
  await input("Name").fill("Riley Hayes");
  await press("Save");
  await accept("Beneficiary Search");
  await find("Riley");
  await text("Riley Hayes");
  await select();
  await dialog
    .locator("tr")
    .filter({ hasText: "Riley" })
    .getByRole("button")
    .click();
  await press("Delete");
  await accept("Cancel");
  await press("Delete");
  await accept("Delete");
  await accept("Beneficiary Search");
  await find("Riley");
  await text("No matching records found.");
  await go("Adj40B");
  await press("Quote");
  await accept("Pension Adjudication 40D");
  await press("Late Adjustment Details");
  await input("Calculated amount").waitFor();
  await go("CreditDetail");
  await press("Find Employer");
  await dialog.locator("tbody button").nth(1).click();
  await press("Save");
  await accept("Pension History");
  await text("Harborline Transit");
  console.log(
    "Beneficiary creation and deletion, quotes and employer picker passed.",
  );
  await go("DemandList");
  await select();
  await input("Change status").selectOption("Approved");
  await input("Gross earnings").fill("640.00");
  await press("Calc");
  await accept("OK");
  assert.equal(await input("Net check").inputValue(), "600.00");
  await press("Save");
  await accept("Demand Check Maintenance");
  await rows.first().waitFor();
  assert.match(await rows.first().innerText(), /Approved/);
  await page.reload();
  await select();
  assert.equal(await input("Gross earnings").inputValue(), "640.00");
  await press("Edit");
  assert.equal(await input("Earnings").inputValue(), "640.00");
  await select();
  await input("Amount").fill("670.00");
  await press("Review");
  await accept("Save");
  await accept("Demand Check Totals");
  assert.equal(await input("Earnings").inputValue(), "670.00");
  await go("DemandCheck");
  assert.equal(await input("Gross earnings").inputValue(), "670.00");
  assert.equal(await input("Net check").inputValue(), "630.00");
  await go("CheckMenu");
  await main
    .locator(".menuRow")
    .filter({ hasText: "Confirm Demand Checks" })
    .getByRole("button")
    .click();
  await accept("Yes");
  await accept("Demand Check Maintenance");
  await rows.first().waitFor();
  assert.match(await rows.first().innerText(), /Confirmed/);
  await go("Adj40B");
  await click("Demo data");
  await input("Sample recipient").selectOption("710246");
  await accept("Switch recipient");
  await text("Calvin Brooks · 710246");
  assert.equal(await input("Beneficiary ID").inputValue(), "B46023");
  await click("Demo data");
  await accept("Reset demo");
  await accept("Restore records");
  await page.waitForURL(base);
  await go("DemandList");
  await rows.first().waitFor();
  assert.match(await rows.first().innerText(), /Pending/);
  console.log(
    "Demand calculation, persistence, changes, review, confirmation, recipient switch and reset passed.",
  );

  const menuTargets = {
    CheckMenu: [
      "CheckExtraction",
      "CheckProofs",
      "CheckPrint",
      "CheckPrintUpdate",
      "CheckRegisters",
      "PrenoteListSUB",
      "EFTNoticeSUB",
      "DemandList",
      "DemandProofs",
      null,
      "DemandList",
      "VoidCheckListSUB",
    ],
    ReportsList: [
      "CheckRegisters",
      "ReportGenerator",
      null,
      null,
      null,
      null,
      "PaymentHistoryReports",
      "VoidCheckListSUB",
    ],
  };
  for (const [menu, targets] of Object.entries(menuTargets)) {
    for (const [index, to] of targets.entries()) {
      await go(menu);
      await main.locator(".menuRow button").nth(index).click();
      if (menu === "CheckMenu" && [3, 5, 10, 11].includes(index))
        await accept("Yes");
      if (menu === "CheckMenu" && index === 10)
        await accept("Demand Check Maintenance");
      if (to) await text("Pension / " + to + ".aspx");
      else await dialog.locator("tbody tr").first().waitFor();
    }
  }
  await go("CheckAlign");
  await press("Align");
  await dialog.locator("tbody tr").first().waitFor();
  await accept("Print Checks");
  await go("CheckSearch");
  await find("Reed");
  await select();
  await press("Reduction Details");
  await input("Social Security age").waitFor();
  await page.keyboard.press("Escape");
  await press("Beneficiaries");
  await text("Elaine Reed");
  await go("YearDetail");
  await main.locator("table").last().locator("tbody button").first().click();
  await input("Transaction").waitFor();
  await go("Adj40C");
  await select();
  await dialog.locator("tbody button").first().click();
  await input("Member benefit").waitFor();
  await go("EarnAndDedList");
  await select();
  await input("Amount").fill("1220.00");
  await press("Review");
  await accept("Save");
  await accept("Earnings and Deductions List");
  assert.equal(await input("Earnings").inputValue(), "1220.00");
  await go("WorkHistory");
  const result = page.waitForEvent("download");
  await press("Export");
  assert.ok((await result).suggestedFilename().endsWith(".csv"));
  console.log(
    "All 20 menu entries, alignment, reductions, linked beneficiaries, history, elections and earnings passed.",
  );
}
