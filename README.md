# Violet Pinnacle Billing

A light, print-friendly billing starter for Violet Pinnacle. Runs locally in a browser and can be packaged as a Windows desktop app.

## Included features
- GST invoice and Non-GST service invoice modes
- Editable service description, SAC, quantity and rate; line amount is shown automatically
- Discount and GST calculation with intra-state CGST/SGST or inter-state IGST
- Advance received and automatically calculated balance payable
- Optional Payment Information and Terms & Conditions sections (each has its own show/hide checkbox)
- Supplied Google Review QR code on the invoice
- Authorised Signature label only, with no signature line
- No due-date field
- Black-and-white or light-violet colour print mode
- A4 print preview and browser Print / Save PDF
- Save, reopen, edit and delete bills on this device
- Existing locally saved bills using the earlier app storage key remain accessible

## Run in a browser
1. Extract the ZIP.
2. Open `index.html` in Chrome or Edge.
3. Enter bill details and service lines. The Amount column updates from quantity × rate.
4. Enter any advance collected. The invoice shows advance received and balance payable.
5. Tick Payment Information and/or Terms & Conditions only when you want those sections printed.
6. Choose Black & White or Color, then click Print / Save PDF.

## Run as a Windows desktop app
Install Node.js LTS from https://nodejs.org/, open Command Prompt in this folder, then run:

```bash
npm install
npm start
```

Build the Windows installer:

```bash
npm run dist
```

The installer is created in the `dist` folder.

## GitHub
Upload the extracted project files and folders to your private GitHub repository. Do not upload `node_modules` or `dist`. Keep the `assets` and `electron` folders intact.

## Important notes
- Advance received is a payment-tracking field only. It is shown against the invoice total and does not change taxable value or GST calculation. Confirm the correct tax treatment of advances for the specific service and applicable rules before issuing the document.
- This is a billing utility, not a GST portal or legal/tax compliance validator. Check GST registration status, invoice type, GSTINs, SAC, place of supply, tax rate and mandatory invoice particulars before issuing an invoice.
- Bills are saved in local browser/app storage on this device. Keep separate backups; clearing browser/app data can remove saved bills. Backup/export and restore are not included yet.
- Google Review QR image is the QR image supplied for this project. Test-scan it from a printed sample before issuing invoices.
