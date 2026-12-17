# MMP Screens

This standalone React project contains the 48 Pension screens. The Tax and Year End sheets are excluded. It uses the navy and red responsive layout and the document's screen order. The forms have been expanded to show usable controls, meaningful labels, tables, confirmation dialogs and report previews. The design references are kept locally and excluded from Git.

## Start locally

Run these commands in PowerShell. Use `npm.cmd ci` first on a new installation.

```powershell
Set-Location D:\MMP_Screens
npm.cmd run dev
```

Open [MMP Screens](http://127.0.0.1:5180/). Use the left navigation to open all 48 options in the seven workbook groups, including report previews. On a narrow display choose **Open screens**. Use **All screens** to search by title, file or design number. Previous and Next follow document order. Related links and action buttons follow the demo workflows.

The original-layout Word wireframes identify textbox positions. The Blue preview accepts typing in matching legacy boxes, including check plan and proof options. For AS400 and Reissue, enter Y or N. Typing updates the current form. Saving follows each screen’s existing demo actions.

## Demo data

The 18 recipients and their contact, bank, benefit, wage and payment records are fictional. Use **Demo data** in the top bar to switch recipients or see recent actions. On narrow screens it appears as a flask icon. Use **Reset demo** and **Restore records** to discard changes. The demo uses this tab's session storage under `mmp.screens.demo.v2`. Saved changes normally survive refresh. Unsaved changes can be lost when navigating away or switching recipients. If browser storage is blocked, changes last in memory only. Never enter real identifiers or bank details.

## Workflows to try

| Start | Steps and expected result |
| --- | --- |
| [Check menu](http://127.0.0.1:5180/?screen=CheckMenu) | Select Check Extraction. Choose Mid-Month, enter 102026 and click Batch Extract. Continue to Check Proofs. The proof list, balancing report and errors use this cycle. |
| [Print checks](http://127.0.0.1:5180/?screen=CheckPrint) | Print a range, then continue to confirmation. No offers a retry. Yes leads to register options. Choose Detail, filter by payment type and preview the register. |
| [Payment inquiry](http://127.0.0.1:5180/?screen=PaymentSearch) | Search for Reed and export the filtered CSV. Select Marcus Reed, choose the November payment and request a reissue dated 2026-11-04. Check the new status under Payment Details and Payment History. |
| [Beneficiary search](http://127.0.0.1:5180/?screen=BeneficiarySearch) | Search for Eleanor, choose her member record, add Riley Hayes and save. Search for Riley and test cancelling or confirming deletion. |
| [Demand checks](http://127.0.0.1:5180/?screen=DemandList) | Select the first record, change gross earnings to 640.00 and choose Calc. With the original 40.00 deduction the net amount is 600.00. Mark Approved, save, and test Edit to change line items. Use Confirm Demand Checks on the Check Menu to confirm approved records. |
| [Adjudication](http://127.0.0.1:5180/?screen=Adj40B) | Use Quote to review preset benefits or Adjudication to browse forms and supporting documents. Switch the recipient to Calvin Brooks and verify that the beneficiary changes. |
| [Pension history](http://127.0.0.1:5180/?screen=History) | Open a year, inspect work and contribution details, then edit the annual credit with the employer and vessel pickers. |
| [Payment methods](http://127.0.0.1:5180/?screen=PaymentMethodsList) | Select a recipient and review the bank. Try a new fictional bank, such as Sample Savings, with ID TEST-17 and routing number 000000191. Verify the list after saving. |
| [Reports](http://127.0.0.1:5180/?screen=ReportsList) | Open a report, test age and date filters where available, sort columns and download a CSV. |

The source documents do not establish all legacy transitions. These flows are provisional UI test paths. Benefit quotes and withholding figures are presets. Demand net amounts use simple arithmetic on entered amounts. Historical payment fixtures remain separate from newly staged runs. Print, approval, payment, extraction and bank actions are simulations. Export creates a real local CSV containing demo data only.

## Service boundary

- `src/services.ts` declares the asynchronous PensionService interface and selects the adapter. The default mode loads `src/mock/service.ts` dynamically. A non-demo value of `VITE_DATA_SOURCE` currently selects an unavailable adapter.
- `src/mock/data.ts` owns fixtures and session state. Details, table queries and report builders live in separate modules in the same directory. The React screens call the service interface.
- For backend integration, implement the service methods against approved endpoints, supply server-side validation and record context, map returned row keys and outcomes to the page IDs in `src/routes.ts`, and select the adapter in `initialize()`. Omit the optional demo controls for live data.

## Verification

Run `npm.cmd run build` followed by `npm.cmd test` with Microsoft Edge installed. The browser tests exercise all 48 screens at six viewport widths, all menu entries and representative end-to-end flows. Run `node verify.mjs --layout` or `node verify.mjs --workflows` after building to run either suite separately. Screenshots go in `.review`.

## Vercel

Import OneSmarterInc/MMP_UI_Blue from main using the repository root. The Vite build runs npm run build and publishes dist. Leave VITE_DATA_SOURCE unset for the static demo. Use fictional data only.
