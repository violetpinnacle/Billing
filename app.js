const $ = id => document.getElementById(id);
const STORAGE_KEY = 'mahizlLabBills_v1';
const SETTINGS_KEY = 'mahizlLabSettings_v1';
const DEFAULT_COLOR = '#2e8344';
const DEFAULT_SELLER_BOX = '#f1f1f2';
const DEFAULT_BUYER_BOX = '#f1f1f2';
const DEFAULT_TABLE_HEAD = '#4b4b4d';
const DEFAULT_DESIGN = 'classic';
const DEFAULT_BRAND_ALIGN = 'center';
const DEFAULT_BRAND_GAP = 0.30;

const DEFAULT_BRAND_IMAGES = [
  { id: 'img-logo', label: 'Logo Icon', src: 'assets/LOGO_2.webp', heightCm: 1.75, widthCm: 0 },
  { id: 'img-wordmark', label: 'Office Name Image', src: 'assets/OFFICE NAME_2.webp', heightCm: 1.65, widthCm: 0 }
];

const DEFAULT_PROFILE = {
  officeName: 'MAHIZL LAB & RESEARCH',
  gstin: '',
  address: '#3, Ground Floor, Blue Nile Stay Complex,\nOpp. Registrar Office, Court Bus Stop,\nThiruvaiyaru, Thanjavur - 613204',
  contact: '6382379295',
  email: 'violetpinnacle@gmail.com',
  website: 'violetpinnacle.netlify.app',
  color: DEFAULT_COLOR,
  sellerBoxColor: DEFAULT_SELLER_BOX,
  buyerBoxColor: DEFAULT_BUYER_BOX,
  tableHeadColor: DEFAULT_TABLE_HEAD,
  design: DEFAULT_DESIGN,
  brandAlign: DEFAULT_BRAND_ALIGN,
  brandGap: DEFAULT_BRAND_GAP,
  brandImages: DEFAULT_BRAND_IMAGES
};

let currentId = null, itemCounter = 0, qrDataUrl = '', draftBrandImages = [];
const today = new Date().toISOString().slice(0, 10);

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `mlr-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function allBills() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeBills(bills) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bills));
}

function nextInvoiceNumber() {
  const now = new Date();
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const fy = `${String(start).slice(-2)}-${String(start + 1).slice(-2)}`;
  const prefix = `MLR/${fy}/`;
  const nums = allBills()
    .map(b => b.invoiceNo || '')
    .filter(n => n.startsWith(prefix))
    .map(n => Number(n.split('/').pop()) || 0);
  return prefix + String(Math.max(0, ...nums) + 1).padStart(3, '0');
}

function money(n) {
  return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function hexToRgb(hex, fallback = { r: 46, g: 131, b: 68 }) {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return fallback;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function getContrastInk(hex) {
  const { r, g, b } = hexToRgb(hex, { r: 75, g: 75, b: 77 });
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#171717' : '#ffffff';
}

function darkenHex(hex, percent = 25) {
  const { r, g, b } = hexToRgb(hex);
  const factor = Math.max(0, Math.min(1, 1 - percent / 100));
  return `#${[r, g, b].map(x => Math.round(x * factor).toString(16).padStart(2, '0')).join('')}`;
}

function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  } catch {
    return {};
  }
}

function getProfile() {
  const saved = getSettings().profile || {};
  const images = Array.isArray(saved.brandImages) ? saved.brandImages : DEFAULT_BRAND_IMAGES;
  return { ...DEFAULT_PROFILE, ...saved, brandImages: images };
}

function renderBrandImages(container, images, isTopbar = false) {
  if (!container) return;
  const list = Array.isArray(images) ? images : [];
  container.innerHTML = list.map(img => {
    if (isTopbar) {
      return `<img src="${esc(img.src)}" alt="${esc(img.label || 'Brand image')}">`;
    }
    const hStyle = Number(img.heightCm) > 0 ? `height:${Number(img.heightCm)}cm;` : 'height:1.65cm;';
    const wStyle = Number(img.widthCm) > 0 ? `width:${Number(img.widthCm)}cm;` : 'width:auto;';
    return `<img src="${esc(img.src)}" alt="${esc(img.label || 'Brand image')}" style="${hStyle}${wStyle}">`;
  }).join('');
}

function applyBrandingAndTheme(profile) {
  const p = { ...DEFAULT_PROFILE, ...(profile || {}) };
  const primary = p.color || DEFAULT_COLOR;
  const dark = darkenHex(primary, 25);
  const { r, g, b } = hexToRgb(primary);

  const sellerBg = p.sellerBoxColor || DEFAULT_SELLER_BOX;
  const buyerBg = p.buyerBoxColor || DEFAULT_BUYER_BOX;
  const tableHeadBg = p.tableHeadColor || DEFAULT_TABLE_HEAD;
  const tableHeadInk = getContrastInk(tableHeadBg);

  document.documentElement.style.setProperty('--green', primary);
  document.documentElement.style.setProperty('--green-dark', dark);
  document.documentElement.style.setProperty('--green-soft', `rgba(${r}, ${g}, ${b}, 0.10)`);
  document.documentElement.style.setProperty('--green-border', `rgba(${r}, ${g}, ${b}, 0.28)`);
  document.documentElement.style.setProperty('--seller-box-bg', sellerBg);
  document.documentElement.style.setProperty('--buyer-box-bg', buyerBg);
  document.documentElement.style.setProperty('--table-head-bg', tableHeadBg);
  document.documentElement.style.setProperty('--table-head-ink', tableHeadInk);

  const gapVal = Number(p.brandGap) >= 0 ? Number(p.brandGap) : DEFAULT_BRAND_GAP;
  document.documentElement.style.setProperty('--brand-gap', `${gapVal}cm`);
  document.documentElement.style.setProperty('--brand-align', p.brandAlign || DEFAULT_BRAND_ALIGN);

  renderBrandImages($('topBrandImages'), p.brandImages, true);
  renderBrandImages($('pBrandImages'), p.brandImages, false);

  document.title = `${p.officeName} | Billing`;

  const design = p.design || DEFAULT_DESIGN;
  document.body.classList.remove('design-classic', 'design-modern', 'design-minimal');
  document.body.classList.add(`design-${design}`);

  const invoiceEl = $('invoicePreview');
  if (invoiceEl) {
    invoiceEl.classList.remove('design-classic', 'design-modern', 'design-minimal');
    invoiceEl.classList.add(`design-${design}`);
  }
}

function saveSettings() {
  const previous = getSettings();
  const s = {
    ...previous,
    bankAccountName: $('bankAccountName').value,
    bankName: $('bankName').value,
    bankAccountNumber: $('bankAccountNumber').value,
    bankIfsc: $('bankIfsc').value,
    bankAccountType: $('bankAccountType').value,
    bankBranch: $('bankBranch').value,
    bankUpi: $('bankUpi').value,
    qrDataUrl
  };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

function loadSettings() {
  const s = getSettings();
  ['bankAccountName', 'bankName', 'bankAccountNumber', 'bankIfsc', 'bankAccountType', 'bankBranch', 'bankUpi']
    .forEach(k => $(k).value = s[k] || '');
  qrDataUrl = s.qrDataUrl || '';
  refreshQrPreview();
  const profile = getProfile();
  if (!currentId && profile.gstin && !$('supplierGstin').value) {
    $('supplierGstin').value = profile.gstin;
  }
  applyBrandingAndTheme(profile);
}

function refreshQrPreview() {
  $('qrEditorPreview').hidden = !qrDataUrl;
  $('qrEditorPreview').src = qrDataUrl || '';
  $('qrUploadHint').hidden = !!qrDataUrl;
}

function renderBrandImagesEditor() {
  const box = $('brandImagesEditor');
  if (!draftBrandImages.length) {
    box.innerHTML = '<p class="hint" style="margin:0;">No header images added. Click "+ Add Image" to upload your logo or office name image.</p>';
    return;
  }

  box.innerHTML = draftBrandImages.map((img, idx) => `
    <div class="brand-img-card" data-idx="${idx}">
      <div class="brand-img-thumb">
        <img src="${esc(img.src)}" alt="${esc(img.label || 'Image')}">
      </div>
      <div class="brand-img-fields">
        <div class="form-grid">
          <label>Label<input type="text" class="bi-label" value="${esc(img.label || '')}" placeholder="e.g. Logo / Office Name"></label>
          <label>Replace image<input type="file" class="bi-file" accept="image/*"></label>
        </div>
        <div class="brand-img-row">
          <label>Height (cm)<input type="number" class="bi-height" min="0.3" max="12" step="0.05" value="${Number(img.heightCm) || 1.65}"></label>
          <label>Width (cm, 0 = auto)<input type="number" class="bi-width" min="0" max="20" step="0.05" value="${Number(img.widthCm) || 0}"></label>
          <div class="brand-img-actions">
            <button type="button" class="secondary bi-up" title="Move left / up" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="secondary bi-down" title="Move right / down" ${idx === draftBrandImages.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="remove-item bi-del" title="Remove image">✕</button>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  box.querySelectorAll('.brand-img-card').forEach(card => {
    const idx = Number(card.dataset.idx);
    card.querySelector('.bi-label').oninput = e => { draftBrandImages[idx].label = e.target.value; };
    card.querySelector('.bi-height').oninput = e => { draftBrandImages[idx].heightCm = Number(e.target.value) || 1.65; };
    card.querySelector('.bi-width').oninput = e => { draftBrandImages[idx].widthCm = Number(e.target.value) || 0; };

    card.querySelector('.bi-file').onchange = e => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('Please select an image file.'); return; }
      if (file.size > 3 * 1024 * 1024) { toast('Please use an image smaller than 3 MB.'); e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onload = () => {
        draftBrandImages[idx].src = String(reader.result);
        renderBrandImagesEditor();
        renderBrandImages($('topBrandImages'), draftBrandImages, true);
        renderBrandImages($('pBrandImages'), draftBrandImages, false);
        toast('Image updated on top & bill.');
      };
      reader.readAsDataURL(file);
    };

    card.querySelector('.bi-up').onclick = () => {
      if (idx <= 0) return;
      [draftBrandImages[idx - 1], draftBrandImages[idx]] = [draftBrandImages[idx], draftBrandImages[idx - 1]];
      renderBrandImagesEditor();
    };

    card.querySelector('.bi-down').onclick = () => {
      if (idx >= draftBrandImages.length - 1) return;
      [draftBrandImages[idx + 1], draftBrandImages[idx]] = [draftBrandImages[idx], draftBrandImages[idx + 1]];
      renderBrandImagesEditor();
    };

    card.querySelector('.bi-del').onclick = () => {
      draftBrandImages.splice(idx, 1);
      renderBrandImagesEditor();
    };
  });
}

function addItem(data = {}) {
  itemCounter++;
  const row = document.createElement('div');
  row.className = 'item-row';
  row.dataset.itemId = itemCounter;
  row.innerHTML = `
    <input class="desc" aria-label="Product or service" placeholder="Product / Service" value="${esc(data.description)}">
    <input class="sac" aria-label="HSN or SAC" placeholder="Code" value="${esc(data.sac)}">
    <input class="qty" aria-label="Quantity" type="number" min="0" step="0.01" value="${data.qty ?? 1}">
    <input class="rate" aria-label="Rate" type="number" min="0" step="0.01" value="${data.rate ?? 0}">
    <input class="item-gst" aria-label="GST rate" type="number" min="0" max="100" step="0.01" list="gstRateOptions" value="${data.gstRate ?? 18}" title="Enter GST percentage">
    <output class="line-amount">₹ 0.00</output>
    <button class="remove-item" type="button" title="Remove line">×</button>
  `;
  row.querySelector('.remove-item').onclick = () => {
    row.remove();
    if (!$('itemsEditor').children.length) addItem();
    updatePreview();
  };
  row.querySelectorAll('input,select').forEach(el => el.addEventListener('input', () => {
    updateRowAmount(row);
    updatePreview();
  }));
  $('itemsEditor').appendChild(row);
  updateRowAmount(row);
  updatePreview();
}

function updateRowAmount(row) {
  const amount = (Number(row.querySelector('.qty').value) || 0) * (Number(row.querySelector('.rate').value) || 0);
  row.querySelector('.line-amount').textContent = '₹ ' + money(amount);
}

function getItems() {
  return [...$('itemsEditor').querySelectorAll('.item-row')].map(r => ({
    description: r.querySelector('.desc').value,
    sac: r.querySelector('.sac').value,
    qty: Number(r.querySelector('.qty').value) || 0,
    rate: Number(r.querySelector('.rate').value) || 0,
    gstRate: Number(r.querySelector('.item-gst').value) || 0
  }));
}

function getData() {
  const mode = document.querySelector('input[name="billMode"]:checked').value;
  return {
    id: currentId || makeId(),
    profile: getProfile(),
    mode,
    invoiceNo: $('invoiceNo').value.trim(),
    invoiceDate: $('invoiceDate').value,
    dueDate: $('dueDate').value,
    customerName: $('customerName').value,
    customerPhone: $('customerPhone').value,
    customerEmail: $('customerEmail').value,
    customerAddress: $('customerAddress').value,
    customerPan: $('customerPan').value,
    customerGstin: $('customerGstin').value,
    placeSupply: $('placeSupply').value,
    supplyType: $('supplyType').value,
    supplierGstin: $('supplierGstin').value,
    items: getItems(),
    sacTitle: $('sacTitleInput').value || 'HSN / SAC',
    discount: Number($('discount').value) || 0,
    advanceReceived: Number($('advanceReceived').value) || 0,
    showPayment: $('showPayment').checked,
    bank: {
      accountName: $('bankAccountName').value,
      bankName: $('bankName').value,
      accountNumber: $('bankAccountNumber').value,
      ifsc: $('bankIfsc').value,
      accountType: $('bankAccountType').value,
      branch: $('bankBranch').value,
      upi: $('bankUpi').value
    },
    qrDataUrl,
    showTerms: $('showTerms').checked,
    terms: $('terms').value,
    showNotes: $('showNotes').checked,
    notes: $('notes').value,
    updatedAt: new Date().toISOString()
  };
}

function calculate(d) {
  const subtotal = d.items.reduce((s, i) => s + i.qty * i.rate, 0);
  const discount = Math.min(Math.max(0, d.discount), subtotal);
  const ratio = subtotal ? discount / subtotal : 0;
  let cgst = 0, sgst = 0, igst = 0;

  const rows = d.items.map(i => {
    const base = i.qty * i.rate;
    const discountShare = base * ratio;
    const taxable = Math.max(0, base - discountShare);
    const rate = d.mode === 'gst' ? i.gstRate : 0;
    const tax = taxable * rate / 100;
    const lineCgst = d.supplyType === 'intra' ? tax / 2 : 0;
    const lineSgst = d.supplyType === 'intra' ? tax / 2 : 0;
    const lineIgst = d.supplyType === 'inter' ? tax : 0;
    cgst += lineCgst;
    sgst += lineSgst;
    igst += lineIgst;
    return { ...i, base, taxable, rate, cgst: lineCgst, sgst: lineSgst, igst: lineIgst, tax, total: taxable + tax };
  });

  const taxable = Math.max(0, subtotal - discount);
  const tax = cgst + sgst + igst;
  const unroundedGrand = taxable + tax;
  const grand = Math.round(unroundedGrand);
  const roundOff = Number((grand - unroundedGrand).toFixed(2));

  return {
    subtotal,
    discount,
    taxable,
    cgst,
    sgst,
    igst,
    tax,
    unroundedGrand,
    roundOff,
    grand,
    balance: Math.max(0, grand - d.advanceReceived),
    rows
  };
}

function dateText(v) {
  if (!v) return '—';
  const d = new Date(`${v}T00:00:00`);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
}

function numberWords(num) {
  if (!Number.isFinite(num)) return '';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function under1000(n) {
    let s = '';
    if (n >= 100) {
      s += ones[Math.floor(n / 100)] + ' Hundred';
      n %= 100;
      if (n) s += ' ';
    }
    if (n >= 20) {
      s += tens[Math.floor(n / 10)];
      if (n % 10) s += ' ' + ones[n % 10];
    } else if (n) {
      s += ones[n];
    }
    return s;
  }

  let n = Math.floor(num), parts = [];
  for (const [v, label] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [1, '']]) {
    if (n >= v) {
      const q = Math.floor(n / v);
      parts.push(under1000(q) + (label ? ' ' + label : ''));
      n %= v;
    }
  }
  let words = parts.join(' ');
  const paise = Math.round((num - Math.floor(num)) * 100);
  if (!words) words = 'Zero';
  return words + ' Rupees' + (paise ? ' And ' + under1000(paise) + ' Paise' : '') + ' Only';
}

function updatePreview() {
  const d = getData(), c = calculate(d), gst = d.mode === 'gst', profile = getProfile();
  applyBrandingAndTheme(profile);

  $('pDocTitle').textContent = gst ? 'TAX INVOICE' : 'INVOICE';
  $('pInvoiceNo').textContent = d.invoiceNo || '—';
  $('pInvoiceDate').textContent = dateText(d.invoiceDate);
  $('pDueDate').textContent = dateText(d.dueDate);
  $('pSupplierName').textContent = profile.officeName;
  $('pSupplierAddress').textContent = profile.address;
  $('pSupplierContact').textContent = [
    profile.contact ? 'Contact: ' + profile.contact : '',
    profile.email ? 'Email: ' + profile.email : '',
    profile.website ? 'Web: ' + profile.website : ''
  ].filter(Boolean).join('\n');
  $('pFooterOffice').textContent = 'For ' + profile.officeName;
  $('pContactStrip').textContent = [profile.contact, profile.email, profile.website].filter(Boolean).join('  |  ');

  const activeSupplierGstin = d.supplierGstin || profile.gstin || '';
  $('pCustomerName').textContent = d.customerName || 'Customer name';
  $('pCustomerAddress').textContent = d.customerAddress || 'Customer address';
  $('pCustomerContact').textContent = [d.customerPhone, d.customerEmail].filter(Boolean).join(' | ');
  $('pCustomerGstin').textContent = gst && d.customerGstin ? 'GSTIN  ' + d.customerGstin : '';
  $('pCustomerPan').textContent = d.customerPan ? 'PAN  ' + d.customerPan : '';
  $('pSupplierGstin').textContent = gst && activeSupplierGstin ? 'GSTIN  ' + activeSupplierGstin : '';
  $('pPlaceSupply').innerHTML = gst ? `Place of Supply <b>${esc(d.placeSupply || '—')}</b>` : '';
  $('pSupplyType').innerHTML = gst ? `Tax Type <b>${d.supplyType === 'intra' ? 'CGST + SGST' : 'IGST'}</b>` : '';

  const sacLabel = d.sacTitle || 'HSN / SAC';
  const inter = gst && d.supplyType === 'inter';

  if (gst) {
    $('pTableHead').innerHTML = `
      <tr>
        <th class="sl-col">#</th>
        <th class="desc-col">Item / Item description</th>
        <th class="hsn-col" id="pSacTitle">${esc(sacLabel)}</th>
        <th class="qty-col">Qty.</th>
        <th class="gst-col">GST</th>
        <th class="taxable-col">Taxable Amount</th>
        <th class="tax-col" id="pTaxHead1">${inter ? 'IGST' : 'CGST'}</th>
        <th class="tax-col" id="pTaxHead2" ${inter ? 'hidden' : ''}>${inter ? '' : 'SGST'}</th>
        <th class="amount-col">Amount</th>
      </tr>
    `;

    $('pItems').innerHTML = c.rows.map((r, n) => `
      <tr>
        <td>${n + 1}</td>
        <td class="item-description">${esc(r.description || '—')}</td>
        <td>${esc(r.sac || '—')}</td>
        <td>${r.qty}</td>
        <td>${r.rate + '%'}</td>
        <td>₹ ${money(r.taxable)}</td>
        <td>₹ ${money(inter ? r.igst : r.cgst)}</td>
        ${inter ? '' : `<td>₹ ${money(r.sgst)}</td>`}
        <td class="line-total">₹ ${money(r.total)}</td>
      </tr>
    `).join('') || `<tr><td colspan="${inter ? 8 : 9}" class="empty-row">Add product or service lines</td></tr>`;
  } else {
    $('pTableHead').innerHTML = `
      <tr>
        <th class="sl-col">#</th>
        <th class="desc-col">Description</th>
        <th class="hsn-col" id="pSacTitle">${esc(sacLabel)}</th>
        <th class="qty-col">Qty.</th>
        <th class="taxable-col">Rate (₹)</th>
        <th class="amount-col">Amount</th>
      </tr>
    `;

    $('pItems').innerHTML = c.rows.map((r, n) => `
      <tr>
        <td>${n + 1}</td>
        <td class="item-description">${esc(r.description || '—')}</td>
        <td>${esc(r.sac || '—')}</td>
        <td>${r.qty}</td>
        <td>₹ ${money(r.rate)}</td>
        <td class="line-total">₹ ${money(r.base)}</td>
      </tr>
    `).join('') || `<tr><td colspan="6" class="empty-row">Add product or service lines</td></tr>`;
  }

  let totals = [['Sub Total', c.subtotal]];
  if (c.discount) totals.push(['Discount', -c.discount]);
  totals.push(['Taxable Amount', c.taxable]);
  if (gst) {
    if (inter) totals.push(['IGST', c.igst]);
    else totals.push(['CGST', c.cgst], ['SGST', c.sgst]);
  }
  totals.push(['Round Off', c.roundOff]);
  if (d.advanceReceived > 0) totals.push(['Advance Received', -d.advanceReceived]);

  $('pTotals').innerHTML = totals.map(([k, v]) =>
    `<div class="total-line"><span>${k}</span><strong>${v < 0 ? '- ' : ''}₹ ${money(Math.abs(v))}</strong></div>`
  ).join('') +
    `<div class="total-line grand"><span>Total</span><strong>₹ ${money(c.grand)}</strong></div>` +
    (d.advanceReceived > 0 ? `<div class="total-line balance-line"><span>Balance Payable</span><strong>₹ ${money(c.balance)}</strong></div>` : '');

  $('pAmountWords').textContent = numberWords(c.grand);

  const b = d.bank || {};
  const bankFields = [
    ['Account Holder Name', b.accountName],
    ['Account Number', b.accountNumber],
    ['IFSC', b.ifsc],
    ['Account Type', b.accountType],
    ['Bank', b.bankName],
    ['Branch', b.branch],
    ['UPI', b.upi]
  ].filter(x => x[1]);

  $('pBankDetails').innerHTML = bankFields.map(([k, v]) =>
    `<div><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`
  ).join('') || '<span>Enter bank details in the editor.</span>';

  $('pQrImage').hidden = !d.qrDataUrl;
  $('pQrImage').src = d.qrDataUrl || '';
  $('pQrPlaceholder').hidden = !!d.qrDataUrl;
  $('pPaymentBlock').hidden = !d.showPayment;
  $('pTerms').textContent = d.terms || '';
  $('pTermsBlock').hidden = !d.showTerms;
  $('pNotes').textContent = d.notes || '';
  $('pNotesBlock').hidden = !d.showNotes;

  $('customerGstinWrap').hidden = !gst;
  $('supplierGstinWrap').hidden = !gst;
  $('supplyTypeWrap').hidden = !gst;
  $('placeSupply').closest('label').hidden = !gst;
  document.querySelectorAll('.item-row').forEach(r => r.classList.toggle('non-gst-mode', !gst));
}

function saveBill() {
  const d = getData();
  if (!d.invoiceNo || !d.customerName) {
    toast('Enter invoice number and customer name first.');
    return;
  }
  if (!d.items.length || d.items.every(i => !i.description)) {
    toast('Add at least one product or service.');
    return;
  }
  const bills = allBills(), idx = bills.findIndex(b => b.id === d.id);
  if (idx >= 0) {
    d.revision = (bills[idx].revision || 1) + 1;
    d.createdAt = bills[idx].createdAt;
    bills[idx] = d;
  } else {
    d.revision = 1;
    d.createdAt = d.updatedAt;
    bills.unshift(d);
  }
  writeBills(bills);
  saveSettings();
  currentId = d.id;
  $('editStatus').textContent = 'Saved · Revision ' + d.revision;
  toast('Bill saved on this device.');
}

function loadBill(id) {
  const d = allBills().find(b => b.id === id);
  if (!d) return;
  currentId = d.id;
  document.querySelector(`input[name="billMode"][value="${d.mode}"]`).checked = true;
  const fields = ['invoiceNo', 'invoiceDate', 'dueDate', 'customerName', 'customerPhone', 'customerEmail', 'customerAddress', 'customerPan', 'customerGstin', 'placeSupply', 'supplyType', 'supplierGstin', 'discount', 'advanceReceived', 'terms', 'notes', 'sacTitleInput'];
  fields.forEach(k => $(k).value = d[k] ?? (k === 'discount' || k === 'advanceReceived' ? 0 : k === 'sacTitleInput' ? 'HSN / SAC' : ''));
  $('showPayment').checked = d.showPayment !== false;
  $('showTerms').checked = !!d.showTerms;
  $('showNotes').checked = !!d.showNotes;

  const b = d.bank || {};
  [['bankAccountName', 'accountName'], ['bankName', 'bankName'], ['bankAccountNumber', 'accountNumber'], ['bankIfsc', 'ifsc'], ['bankAccountType', 'accountType'], ['bankBranch', 'branch'], ['bankUpi', 'upi']]
    .forEach(([id, key]) => $(id).value = b[key] || '');

  qrDataUrl = d.qrDataUrl || '';
  refreshQrPreview();
  $('itemsEditor').innerHTML = '';
  itemCounter = 0;
  (d.items || []).forEach(addItem);
  if (!d.items?.length) addItem();
  $('editStatus').textContent = 'Editing saved bill · Revision ' + (d.revision || 1);
  $('savedDialog').close();
  updatePreview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function newBill() {
  currentId = null;
  ['customerName', 'customerPhone', 'customerEmail', 'customerAddress', 'customerPan', 'customerGstin', 'placeSupply', 'supplierGstin', 'dueDate', 'terms', 'notes']
    .forEach(k => $(k).value = '');
  $('invoiceDate').value = today;
  $('discount').value = 0;
  $('advanceReceived').value = 0;
  $('showPayment').checked = true;
  $('showTerms').checked = false;
  $('showNotes').checked = false;
  $('invoiceNo').value = nextInvoiceNumber();
  $('sacTitleInput').value = 'HSN / SAC';
  $('itemsEditor').innerHTML = '';
  itemCounter = 0;
  addItem();
  loadSettings();
  $('editStatus').textContent = 'New invoice';
  updatePreview();
}

function showSaved() {
  const bills = allBills();
  $('savedList').innerHTML = bills.length ? bills.map(b => `
    <div class="saved-row">
      <div>
        <strong>${esc(b.invoiceNo)}</strong>
        <small>${esc(b.customerName)} · ${b.mode === 'gst' ? 'GST' : 'Non-GST'} · ${esc(b.invoiceDate || '')}</small>
      </div>
      <div class="saved-actions">
        <button class="secondary" data-load="${esc(b.id)}">Open / Edit</button>
        <button class="secondary" data-delete="${esc(b.id)}">Delete</button>
      </div>
    </div>
  `).join('') : '<p>No saved bills yet.</p>';

  $('savedList').querySelectorAll('[data-load]').forEach(x => x.onclick = () => loadBill(x.dataset.load));
  $('savedList').querySelectorAll('[data-delete]').forEach(x => x.onclick = () => {
    if (confirm('Delete this saved bill from this device?')) {
      writeBills(allBills().filter(b => b.id !== x.dataset.delete));
      showSaved();
      toast('Saved bill deleted.');
    }
  });
  $('savedDialog').showModal();
}

function openProfile() {
  const p = getProfile();
  $('profileOfficeName').value = p.officeName;
  $('profileGstin').value = p.gstin || $('supplierGstin').value || '';
  $('profileAddress').value = p.address;
  $('profileContact').value = p.contact;
  $('profileEmail').value = p.email;
  $('profileWebsite').value = p.website;
  $('profileColor').value = p.color || DEFAULT_COLOR;
  $('profileSellerBoxColor').value = p.sellerBoxColor || DEFAULT_SELLER_BOX;
  $('profileBuyerBoxColor').value = p.buyerBoxColor || DEFAULT_BUYER_BOX;
  $('profileTableHeadColor').value = p.tableHeadColor || DEFAULT_TABLE_HEAD;
  $('profileDesign').value = p.design || DEFAULT_DESIGN;
  $('profileBrandAlign').value = p.brandAlign || DEFAULT_BRAND_ALIGN;
  $('profileBrandGap').value = Number(p.brandGap) >= 0 ? Number(p.brandGap) : DEFAULT_BRAND_GAP;
  draftBrandImages = JSON.parse(JSON.stringify(p.brandImages || DEFAULT_BRAND_IMAGES));
  renderBrandImagesEditor();
  $('profileDialog').showModal();
}

function saveProfile() {
  const gapVal = Number($('profileBrandGap').value);
  const gstinVal = $('profileGstin').value.trim().toUpperCase();
  const profile = {
    officeName: $('profileOfficeName').value.trim() || DEFAULT_PROFILE.officeName,
    gstin: gstinVal,
    address: $('profileAddress').value.trim(),
    contact: $('profileContact').value.trim(),
    email: $('profileEmail').value.trim(),
    website: $('profileWebsite').value.trim(),
    color: $('profileColor').value || DEFAULT_COLOR,
    sellerBoxColor: $('profileSellerBoxColor').value || DEFAULT_SELLER_BOX,
    buyerBoxColor: $('profileBuyerBoxColor').value || DEFAULT_BUYER_BOX,
    tableHeadColor: $('profileTableHeadColor').value || DEFAULT_TABLE_HEAD,
    design: $('profileDesign').value || DEFAULT_DESIGN,
    brandAlign: $('profileBrandAlign').value || DEFAULT_BRAND_ALIGN,
    brandGap: gapVal >= 0 ? gapVal : DEFAULT_BRAND_GAP,
    brandImages: draftBrandImages
  };
  const settings = getSettings();
  settings.profile = profile;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  $('supplierGstin').value = gstinVal;
  applyBrandingAndTheme(profile);
  $('profileDialog').close();
  updatePreview();
  toast('Profile, GSTIN, colors & header images saved.');
}

$('profileBtn').onclick = openProfile;
$('closeProfile').onclick = () => $('profileDialog').close();
$('cancelProfile').onclick = () => $('profileDialog').close();
$('saveProfile').onclick = saveProfile;
$('resetColorBtn').onclick = () => { $('profileColor').value = DEFAULT_COLOR; };
$('resetSellerBoxBtn').onclick = () => { $('profileSellerBoxColor').value = DEFAULT_SELLER_BOX; };
$('resetBuyerBoxBtn').onclick = () => { $('profileBuyerBoxColor').value = DEFAULT_BUYER_BOX; };
$('resetTableHeadBtn').onclick = () => { $('profileTableHeadColor').value = DEFAULT_TABLE_HEAD; };

$('resetBrandImagesBtn').onclick = () => {
  draftBrandImages = JSON.parse(JSON.stringify(DEFAULT_BRAND_IMAGES));
  renderBrandImagesEditor();
  renderBrandImages($('topBrandImages'), draftBrandImages, true);
  renderBrandImages($('pBrandImages'), draftBrandImages, false);
  toast('Default images restored.');
};

$('addBrandImageBtn').onclick = () => {
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'image/*';
  picker.onchange = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast('Please select an image file.'); return; }
    if (file.size > 3 * 1024 * 1024) { toast('Please use an image smaller than 3 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      draftBrandImages.push({
        id: makeId(),
        label: file.name.replace(/\.[^.]+$/, ''),
        src: String(reader.result),
        heightCm: 1.65,
        widthCm: 0
      });
      renderBrandImagesEditor();
      renderBrandImages($('topBrandImages'), draftBrandImages, true);
      renderBrandImages($('pBrandImages'), draftBrandImages, false);
      toast('New header image added to top & bill.');
    };
    reader.readAsDataURL(file);
  };
  picker.click();
};

$('addItemBtn').onclick = () => addItem();
$('saveBtn').onclick = saveBill;
$('previewBtn').onclick = () => { saveSettings(); updatePreview(); toast('Preview updated.'); };
$('printBtn').onclick = () => { saveSettings(); updatePreview(); window.print(); };
$('newBtn').onclick = newBill;
$('savedBtn').onclick = showSaved;
$('closeSaved').onclick = () => $('savedDialog').close();

document.querySelectorAll('input[name="billMode"]').forEach(x => x.onchange = updatePreview);
['invoiceNo', 'invoiceDate', 'dueDate', 'customerName', 'customerPhone', 'customerEmail', 'customerAddress', 'customerPan', 'customerGstin', 'placeSupply', 'supplyType', 'supplierGstin', 'discount', 'advanceReceived', 'sacTitleInput', 'terms', 'notes']
  .forEach(id => $(id).addEventListener('input', updatePreview));
['showPayment', 'showTerms', 'showNotes']
  .forEach(id => $(id).addEventListener('change', updatePreview));
['bankAccountName', 'bankName', 'bankAccountNumber', 'bankIfsc', 'bankAccountType', 'bankBranch', 'bankUpi']
  .forEach(id => $(id).addEventListener('input', () => { saveSettings(); updatePreview(); }));

$('qrUpload').addEventListener('change', e => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    toast('Please select an image file.');
    return;
  }
  if (file.size > 3 * 1024 * 1024) {
    toast('Please use a QR image smaller than 3 MB.');
    e.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    qrDataUrl = String(reader.result);
    refreshQrPreview();
    saveSettings();
    updatePreview();
    toast('Payment QR image updated.');
  };
  reader.readAsDataURL(file);
});

$('removeQrBtn').onclick = () => {
  qrDataUrl = '';
  $('qrUpload').value = '';
  refreshQrPreview();
  saveSettings();
  updatePreview();
  toast('QR image removed.');
};

loadSettings();
$('invoiceDate').value = today;
$('invoiceNo').value = nextInvoiceNumber();
addItem();
updatePreview();
