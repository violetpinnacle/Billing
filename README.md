# Violet Pinnacle Billing

Offline-first billing starter project for **Violet Pinnacle**. It runs in a browser and can be packaged as a Windows desktop installer.

## Included
- GST invoice and Non-GST bill modes
- Editable customer and service fields
- Multiple service lines, SAC, quantity and rate
- GST calculation with intra-state CGST/SGST or inter-state IGST
- Discount, live A4 preview and browser Print / Save PDF
- Save, reopen, edit and delete bills on the same device
- Local browser/app storage; no server account required

## 1. Run as an offline website
1. Extract the ZIP.
2. Open `index.html` in Chrome or Edge.
3. Create a bill, choose **Update preview**, then **Print / Save PDF**.
4. Use **Saved bills** to reopen and edit records.

For regular business use, prefer the Windows app below because browser storage can be cleared by browser settings.

## 2. Run as a Windows desktop app
Install **Node.js LTS** from https://nodejs.org/ and restart the terminal.
1. Extract this project.
2. Open the project folder in File Explorer.
3. Click the address bar, type `cmd`, and press Enter.
4. Run:
   ```bash
   npm install
   npm start
   ```

## 3. Build a Windows installer
In the same command window:
```bash
npm run dist
```
The installer will be created inside the `dist` folder. Copy it to your PC and install it.

## 4. Put this project on GitHub
1. Sign in at https://github.com/.
2. Click **New repository**.
3. Repository name: `violet-pinnacle-billing`.
4. Choose **Private** if you want the source code private.
5. Create the repository.
6. Upload the extracted project files (not the ZIP) using **Add file → Upload files**.
7. Commit the upload.

When you change code later, upload the changed files to the same repository. Do not upload `node_modules` or `dist`.

## 5. Your business details
The supplied business address, phone, email, website and logo are placed in the invoice preview. Edit `index.html` if these details change.

## Important accounting and data notes
- This is a starter billing tool, not a GST portal or accounting/tax compliance validator.
- Confirm your GST registration status, invoice type, supplier/customer GSTIN, SAC, place of supply, applicable tax rate and mandatory particulars before issuing an invoice.
- Non-GST mode suppresses GST fields and tax calculation. It does not decide whether you are legally required to register or charge GST.
- Saved data is stored locally in the app/browser profile. Export/backup and restore are not yet implemented; do not rely on one device copy as your only record. Keep separate regular backups.
- The app currently allows saved bills to be edited. Maintain your own revision/cancellation controls and follow applicable record-keeping requirements.
- This starter does not yet include bank details, payment status, invoice amount-in-words, data export/import, multi-user access, or audit-grade immutable records.
- Before live client use, test sample invoices and have the invoice layout and tax logic checked by your tax professional.
