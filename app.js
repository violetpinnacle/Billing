
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "violetPinnacleBills_v1";

let currentId = null;
let itemCounter = 0;

const today = new Date().toISOString().slice(0, 10);

$("invoiceDate").value = today;
$("invoiceNo").value = nextInvoiceNumber();

function makeId() {
  return (globalThis.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : `vp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function allBills() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeBills(bills) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bills));
}

function nextInvoiceNumber() {
  const year = new Date().getFullYear();
  const fyStart = new Date().getMonth() >= 3 ? year : year - 1;
  const fy = `${String(fyStart).slice(-2)}-${String(fyStart + 1).slice(-2)}`;
  const prefix = `VP/${fy}/`;

  const nums = allBills()
    .map(b => b.invoiceNo || "")
    .filter(n => n.startsWith(prefix))
    .map(n => Number(n.split("/").pop()) || 0);

  return prefix + String(Math.max(0, ...nums) + 1).padStart(3, "0");
}

function money(n) {
  return Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function escapeAttr(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function gstOptions(selected = 18) {
  return [0, 5, 12, 18, 28].map(rate =>
    `<option value="${rate}" ${Number(selected) === rate ? "selected" : ""}>${rate}%</option>`
  ).join("");
}

// ADD PRODUCT / SERVICE
function addItem(data = {}) {
  itemCounter++;

  const row = document.createElement("div");
  row.className = "item-row";
  row.dataset.itemId = itemCounter;

  row.innerHTML = `
    <input class="desc"
      aria-label="Product or service description"
      placeholder="Product / service"
      value="${escapeAttr(data.description || "")}">

    <input class="sac"
      aria-label="HSN or SAC"
      placeholder="HSN/SAC"
      value="${escapeAttr(data.sac || "")}">

    <input class="qty"
      aria-label="Quantity"
      type="number"
      min="0"
      step="0.01"
      value="${data.qty ?? 1}">

    <input class="rate"
      aria-label="Rate in rupees"
      type="number"
      min="0"
      step="0.01"
      placeholder="Rate"
      value="${data.rate ?? 0}">

    <select class="item-gst" aria-label="GST rate">
      ${gstOptions(data.gstRate ?? 18)}
    </select>

    <output class="line-amount">
      ₹ ${money((Number(data.qty ?? 1) || 0) * (Number(data.rate ?? 0) || 0))}
    </output>

    <button class="remove-item"
      type="button"
      title="Remove line">×</button>
  `;

  row.querySelector(".remove-item").addEventListener("click", () => {
    row.remove();

    if (!$("itemsEditor").children.length) {
      addItem();
    }

    updatePreview();
  });

  row.querySelectorAll("input, select").forEach(el => {
    el.addEventListener("input", () => {
      updateRowAmount(row);
      updatePreview();
    });

    el.addEventListener("change", updatePreview);
  });

  $("itemsEditor").appendChild(row);

  updateRowAmount(row);
  updatePreview();
}

function updateRowAmount(row) {
  const qty = Number(row.querySelector(".qty").value || 0);
  const rate = Number(row.querySelector(".rate").value || 0);

  row.querySelector(".line-amount").textContent =
    "₹ " + money(qty * rate);
}

// GET PRODUCT DETAILS
function getItems() {
  return [...$("itemsEditor").querySelectorAll(".item-row")].map(row => ({
    description: row.querySelector(".desc").value,
    sac: row.querySelector(".sac").value,
    qty: Number(row.querySelector(".qty").value || 0),
    rate: Number(row.querySelector(".rate").value || 0),
    gstRate: Number(row.querySelector(".item-gst").value || 0)
  }));
}

// GET INVOICE DATA
function getData() {
  const mode = document.querySelector(
    'input[name="billMode"]:checked'
  ).value;

  return {
    id: currentId || makeId(),
    mode,

    invoiceNo: $("invoiceNo").value.trim(),
    invoiceDate: $("invoiceDate").value,

    customerName: $("customerName").value,
    customerPhone: $("customerPhone").value,
    customerEmail: $("customerEmail").value,
    customerAddress: $("customerAddress").value,
    customerGstin: $("customerGstin").value,

    placeSupply: $("placeSupply").value,

    // CUSTOMIZABLE SAC COLUMN HEADING
    sacTitle: $("sacTitleInput").value.trim() || "SAC",

    supplyType: $("supplyType").value,
    supplierGstin: $("supplierGstin").value,

    items: getItems(),

    discount: Number($("discount").value || 0),
    advanceReceived: Number($("advanceReceived").value || 0),

    showPayment: $("showPayment").checked,
    paymentInfo: $("paymentInfo").value,

    showTerms: $("showTerms").checked,
    terms: $("terms").value,

    updatedAt: new Date().toISOString()
  };
}

// GST CALCULATION
function calculate(d) {
  const subtotal = d.items.reduce(
    (sum, item) => sum + item.qty * item.rate,
    0
  );

  const discount = Math.min(
    Math.max(0, d.discount),
    subtotal
  );

  const lineResults = d.items.map(item => {
    const gross = item.qty * item.rate;

    const share = subtotal > 0
      ? discount * gross / subtotal
      : 0;

    const taxable = Math.max(0, gross - share);

    const gstRate = d.mode === "gst"
      ? Number(item.gstRate || 0)
      : 0;

    const tax = taxable * gstRate / 100;

    return {
      ...item,
      gross,
      discountShare: share,
      taxable,
      gstRate,
      tax,
      total: taxable + tax
    };
  });

  const taxableTotal = lineResults.reduce(
    (sum, item) => sum + item.taxable,
    0
  );

  const taxTotal = lineResults.reduce(
    (sum, item) => sum + item.tax,
    0
  );

  const grandTotal = taxableTotal + taxTotal;

  const cgst = d.supplyType === "intra"
    ? taxTotal / 2
    : 0;

  const sgst = d.supplyType === "intra"
    ? taxTotal / 2
    : 0;

  const igst = d.supplyType === "inter"
    ? taxTotal
    : 0;

  return {
    subtotal,
    discount,
    lineResults,
    taxableTotal,
    taxTotal,
    cgst,
    sgst,
    igst,
    grandTotal,
    balance: Math.max(
      0,
      grandTotal - Math.max(0, d.advanceReceived)
    )
  };
}

// UPDATE INVOICE PREVIEW
function updatePreview() {
  const d = getData();
  const c = calculate(d);
  const gst = d.mode === "gst";

  $("pDocTitle").textContent = gst
    ? "TAX INVOICE"
    : "SERVICE INVOICE";

  $("pInvoiceNo").textContent =
    "Invoice No: " + (d.invoiceNo || "—");

  $("pInvoiceDate").textContent =
    "Invoice Date: " + (d.invoiceDate || "—");

  $("pCustomerName").textContent =
    d.customerName || "Customer name";

  $("pCustomerAddress").textContent =
    d.customerAddress || "Customer address";

  $("pCustomerContact").textContent =
    [d.customerPhone, d.customerEmail]
      .filter(Boolean)
      .join(" | ");

  $("pCustomerGstin").textContent =
    gst && d.customerGstin
      ? "GSTIN: " + d.customerGstin
      : "";

  $("pSupplierGstin").textContent =
    gst && d.supplierGstin
      ? "GSTIN: " + d.supplierGstin
      : "";

  $("pSupplyLine").textContent = gst
    ? `Place of Supply: ${d.placeSupply || "—"} | ${
        d.supplyType === "intra" ? "CGST + SGST" : "IGST"
      }`
    : "";

  // UPDATE CUSTOMIZABLE SAC HEADING IN PRINT PREVIEW
  $("pSacTitle").textContent = d.sacTitle || "SAC";

  // PRODUCT TABLE
  $("pItems").innerHTML = c.lineResults.map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(item.description || "—")}</td>
      <td>${escapeHtml(item.sac || "—")}</td>
      <td>${item.qty}</td>
      <td>${money(item.rate)}</td>
      <td>${gst ? item.gstRate + "%" : "—"}</td>
      <td>${money(item.gross)}</td>
    </tr>
  `).join("") ||
    '<tr><td colspan="7">Add product or service lines</td></tr>';

  // INVOICE TOTALS
  const lines = [
    ["Subtotal", c.subtotal],
    ...(c.discount > 0
      ? [["Discount", -c.discount]]
      : []),
    ["Taxable value", c.taxableTotal]
  ];

  if (gst) {
    const rateGroups = {};

    c.lineResults.forEach(item => {
      if (!rateGroups[item.gstRate]) {
        rateGroups[item.gstRate] = {
          taxable: 0,
          tax: 0
        };
      }

      rateGroups[item.gstRate].taxable += item.taxable;
      rateGroups[item.gstRate].tax += item.tax;
    });

    Object.keys(rateGroups)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach(rate => {
        const group = rateGroups[rate];

        if (group.tax === 0) return;

        if (d.supplyType === "intra") {
          lines.push([
            `CGST @ ${rate / 2}%`,
            group.tax / 2
          ]);

          lines.push([
            `SGST @ ${rate / 2}%`,
            group.tax / 2
          ]);
        } else {
          lines.push([
            `IGST @ ${rate}%`,
            group.tax
          ]);
        }
      });
  }

  lines.push(["Invoice total", c.grandTotal]);

  if (d.advanceReceived > 0) {
    lines.push(["Advance received", -d.advanceReceived]);
    lines.push(["Balance payable", c.balance]);
  }

  $("pTotals").innerHTML =
    lines.map(([label, value]) => `
      <div class="total-line ${
        label === "Balance payable" ? "balance-line" : ""
      }">
        <span>${label}</span>
        <strong>₹ ${money(value)}</strong>
      </div>
    `).join("") +
    `
      <div class="total-line grand">
        <span>Grand Total</span>
        <strong>₹ ${money(c.grandTotal)}</strong>
      </div>
    `;

  // PAYMENT AND TERMS
  $("pPayment").textContent = d.paymentInfo || "";
  $("pTerms").textContent = d.terms || "";

  $("pPaymentBlock").hidden = !d.showPayment;
  $("pTermsBlock").hidden = !d.showTerms;

  // GST FIELDS
  $("customerGstinWrap").hidden = !gst;
  $("placeSupplyWrap").hidden = !gst;
  $("supplyTypeWrap").hidden = !gst;
  $("supplierGstinWrap").hidden = !gst;

  document.querySelectorAll(".item-gst").forEach(el => {
    el.disabled = !gst;

    el.closest(".item-row")
      .classList.toggle("non-gst-mode", !gst);
  });

  document.querySelector(
    ".item-editor-head span:nth-child(5)"
  ).hidden = !gst;
}

// NOTIFICATION
function toast(message) {
  const el = $("toast");

  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => {
    el.classList.remove("show");
  }, 2400);
}

// SAVE BILL
function saveBill() {
  const d = getData();

  if (!d.invoiceNo || !d.customerName) {
    toast("Enter invoice number and customer name first.");
    return;
  }

  if (!d.items.length ||
      d.items.every(item => !item.description)) {
    toast("Add at least one product or service description.");
    return;
  }

  const bills = allBills();

  const index = bills.findIndex(
    bill => bill.id === d.id
  );

  if (index >= 0) {
    d.revision = (bills[index].revision || 1) + 1;
    d.createdAt = bills[index].createdAt;
    bills[index] = d;
  } else {
    d.revision = 1;
    d.createdAt = d.updatedAt;
    bills.unshift(d);
  }

  writeBills(bills);

  currentId = d.id;

  $("editStatus").textContent =
    "Saved · Revision " + d.revision;

  toast("Bill saved on this device.");
}

// LOAD SAVED BILL
function loadBill(id) {
  const d = allBills().find(
    bill => bill.id === id
  );

  if (!d) return;

  currentId = d.id;

  document.querySelector(
    `input[name="billMode"][value="${d.mode}"]`
  ).checked = true;

  [
    "invoiceNo",
    "invoiceDate",
    "customerName",
    "customerPhone",
    "customerEmail",
    "customerAddress",
    "customerGstin",
    "placeSupply",
    "supplyType",
    "supplierGstin",
    "discount",
    "advanceReceived",
    "paymentInfo",
    "terms"
  ].forEach(key => {
    if ($(key)) {
      $(key).value = d[key] ??
        (key === "advanceReceived" ? 0 : "");
    }
  });

  // RESTORE CUSTOM SAC HEADING
  $("sacTitleInput").value = d.sacTitle || "SAC";

  $("showPayment").checked = !!d.showPayment;
  $("showTerms").checked = !!d.showTerms;

  $("itemsEditor").innerHTML = "";

  (d.items || []).forEach(item => {
    addItem({
      ...item,
      gstRate: item.gstRate ?? d.gstRate ?? 18
    });
  });

  if (!d.items?.length) {
    addItem();
  }

  $("editStatus").textContent =
    "Editing saved bill · Revision " + (d.revision || 1);

  $("savedDialog").close();

  updatePreview();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// NEW BILL
function newBill() {
  currentId = null;

  [
    "customerName",
    "customerPhone",
    "customerEmail",
    "customerAddress",
    "customerGstin",
    "placeSupply",
    "supplierGstin",
    "paymentInfo",
    "terms"
  ].forEach(key => {
    $(key).value = "";
  });

  $("invoiceDate").value = today;
  $("discount").value = 0;
  $("advanceReceived").value = 0;

  $("showPayment").checked = false;
  $("showTerms").checked = false;

  $("invoiceNo").value = nextInvoiceNumber();

  $("itemsEditor").innerHTML = "";

  addItem();

  $("editStatus").textContent = "New invoice";

  updatePreview();
}

// SHOW SAVED BILLS
function showSaved() {
  const list = $("savedList");
  const bills = allBills();

  list.innerHTML = bills.length
    ? bills.map(bill => `
      <div class="saved-row">
        <div>
          <strong>${escapeHtml(bill.invoiceNo)}</strong>
          <small>
            ${escapeHtml(bill.customerName)}
            · ${bill.mode === "gst" ? "GST" : "Non-GST"}
            · ${bill.invoiceDate || ""}
          </small>
        </div>

        <div class="saved-actions">
          <button class="secondary"
            data-load="${bill.id}">
            Open / Edit
          </button>

          <button class="secondary"
            data-delete="${bill.id}">
            Delete
          </button>
        </div>
      </div>
    `).join("")
    : "<p>No saved bills yet.</p>";

  list.querySelectorAll("[data-load]").forEach(button => {
    button.onclick = () => loadBill(button.dataset.load);
  });

  list.querySelectorAll("[data-delete]").forEach(button => {
    button.onclick = () => {
      if (confirm(
        "Delete this saved bill from this device? This cannot be undone."
      )) {
        writeBills(
          allBills().filter(
            bill => bill.id !== button.dataset.delete
          )
        );

        showSaved();
        toast("Saved bill deleted.");
      }
    };
  });

  $("savedDialog").showModal();
}

// BUTTON EVENTS
$("addItemBtn").onclick = () => addItem();

$("saveBtn").onclick = saveBill;

$("previewBtn").onclick = () => {
  updatePreview();
  toast("Preview updated.");
};

$("printMode").onchange = () => {
  document.documentElement.dataset.printMode =
    $("printMode").value;
};

document.documentElement.dataset.printMode =
  $("printMode").value;

$("printBtn").onclick = () => {
  document.documentElement.dataset.printMode =
    $("printMode").value;

  updatePreview();
  window.print();
};

$("newBtn").onclick = newBill;

$("savedBtn").onclick = showSaved;

$("closeSaved").onclick = () => {
  $("savedDialog").close();
};

// GST / NON-GST SELECTION
document.querySelectorAll(
  'input[name="billMode"]'
).forEach(input => {
  input.onchange = updatePreview;
});

// INPUT EVENTS
[
  "invoiceNo",
  "invoiceDate",
  "customerName",
  "customerPhone",
  "customerEmail",
  "customerAddress",
  "customerGstin",
  "placeSupply",
  "supplyType",
  "supplierGstin",
  "discount",
  "advanceReceived",
  "paymentInfo",
  "terms",
  "sacTitleInput"
].forEach(key => {
  $(key).addEventListener("input", updatePreview);
});

["showPayment", "showTerms"].forEach(key => {
  $(key).addEventListener("change", updatePreview);
});

// INITIALIZE
addItem();
updatePreview();
