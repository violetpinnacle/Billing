const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "violetPinnacleBills_v1";
let currentId = null;
let itemCounter = 0;
const today = new Date().toISOString().slice(0, 10);
$("invoiceDate").value = today;
$("invoiceNo").value = nextInvoiceNumber();

function makeId(){return (globalThis.crypto&&crypto.randomUUID)?crypto.randomUUID():`vp-${Date.now()}-${Math.random().toString(16).slice(2)}`}
function allBills(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]")}catch{return []}}
function writeBills(bills){localStorage.setItem(STORAGE_KEY,JSON.stringify(bills))}
function nextInvoiceNumber(){
  const year=new Date().getFullYear(), fyStart=new Date().getMonth()>=3?year:year-1;
  const fy=`${String(fyStart).slice(-2)}-${String(fyStart+1).slice(-2)}`, prefix=`VP/${fy}/`;
  const nums=allBills().map(b=>b.invoiceNo||"").filter(n=>n.startsWith(prefix)).map(n=>Number(n.split("/").pop())||0);
  return prefix+String(Math.max(0,...nums)+1).padStart(3,"0");
}
function money(n){return Number(n||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2})}
function escapeAttr(s){return String(s).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;")}
function escapeHtml(s){return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")}
function addItem(data={}){
  itemCounter++;
  const row=document.createElement("div"); row.className="item-row"; row.dataset.itemId=itemCounter;
  row.innerHTML=`<input class="desc" aria-label="Service description" placeholder="Service description" value="${escapeAttr(data.description||"")}"><input class="sac" aria-label="SAC" placeholder="SAC" value="${escapeAttr(data.sac||"")}"><input class="qty" aria-label="Quantity" type="number" min="0" step="0.01" value="${data.qty??1}"><input class="rate" aria-label="Rate in rupees" type="number" min="0" step="0.01" placeholder="Enter rate" value="${data.rate??0}"><output class="line-amount">₹ ${money((Number(data.qty??1)||0)*(Number(data.rate??0)||0))}</output><button class="remove-item" type="button" title="Remove line">×</button>`;
  row.querySelector("button").addEventListener("click",()=>{row.remove();if(!$ ("itemsEditor").children.length)addItem();updatePreview()});
  row.querySelectorAll("input").forEach(i=>i.addEventListener("input",()=>{updateRowAmount(row);updatePreview()}));
  $("itemsEditor").appendChild(row); updateRowAmount(row); updatePreview();
}
function updateRowAmount(row){const qty=Number(row.querySelector(".qty").value||0),rate=Number(row.querySelector(".rate").value||0);row.querySelector(".line-amount").textContent="₹ "+money(qty*rate)}
function getItems(){return [...$("itemsEditor").querySelectorAll(".item-row")].map(r=>({description:r.querySelector(".desc").value,sac:r.querySelector(".sac").value,qty:Number(r.querySelector(".qty").value||0),rate:Number(r.querySelector(".rate").value||0)}))}
function getData(){
  const mode=document.querySelector('input[name="billMode"]:checked').value;
  return {id:currentId||makeId(),mode,invoiceNo:$("invoiceNo").value.trim(),invoiceDate:$("invoiceDate").value,customerName:$("customerName").value,customerPhone:$("customerPhone").value,customerEmail:$("customerEmail").value,customerAddress:$("customerAddress").value,customerGstin:$("customerGstin").value,placeSupply:$("placeSupply").value,supplyType:$("supplyType").value,supplierGstin:$("supplierGstin").value,items:getItems(),discount:Number($("discount").value||0),gstRate:Number($("gstRate").value||0),advanceReceived:Number($("advanceReceived").value||0),showPayment:$("showPayment").checked,paymentInfo:$("paymentInfo").value,showTerms:$("showTerms").checked,terms:$("terms").value,updatedAt:new Date().toISOString()};
}
function calc(d){const subtotal=d.items.reduce((s,i)=>s+i.qty*i.rate,0),taxable=Math.max(0,subtotal-d.discount),tax=d.mode==="gst"?taxable*d.gstRate/100:0,grand=taxable+tax;return {subtotal,taxable,tax,grand,cgst:d.supplyType==="intra"?tax/2:0,sgst:d.supplyType==="intra"?tax/2:0,igst:d.supplyType==="inter"?tax:0,balance:Math.max(0,grand-d.advanceReceived)}}
function updatePreview(){
  const d=getData(),c=calc(d),gst=d.mode==="gst";
  $("pDocTitle").textContent=gst?"TAX INVOICE":"SERVICE INVOICE";
  $("pInvoiceNo").textContent="Invoice No: "+(d.invoiceNo||"—");$("pInvoiceDate").textContent="Invoice Date: "+(d.invoiceDate||"—");
  $("pCustomerName").textContent=d.customerName||"Customer name";$("pCustomerAddress").textContent=d.customerAddress||"Customer address";
  $("pCustomerContact").textContent=[d.customerPhone,d.customerEmail].filter(Boolean).join(" | ");
  $("pCustomerGstin").textContent=gst&&d.customerGstin?"GSTIN: "+d.customerGstin:"";$("pSupplierGstin").textContent=gst&&d.supplierGstin?"GSTIN: "+d.supplierGstin:"";
  $("pSupplyLine").textContent=gst?`Place of Supply: ${d.placeSupply||"—"}  |  ${d.supplyType==="intra"?"CGST + SGST":"IGST"}`:"";
  $("pItems").innerHTML=d.items.map((i,n)=>`<tr><td>${n+1}</td><td>${escapeHtml(i.description||"—")}</td><td>${escapeHtml(i.sac||"—")}</td><td>${i.qty}</td><td>${money(i.rate)}</td><td>${money(i.qty*i.rate)}</td></tr>`).join("")||'<tr><td colspan="6">Add service lines</td></tr>';
  let lines=[["Subtotal",c.subtotal]];if(d.discount>0)lines.push(["Discount",-d.discount]);lines.push(["Taxable value",c.taxable]);
  if(gst){if(d.supplyType==="intra"){lines.push([`CGST (${d.gstRate/2}%)`,c.cgst],[`SGST (${d.gstRate/2}%)`,c.sgst])}else lines.push([`IGST (${d.gstRate}%)`,c.igst])}
  lines.push(["Invoice total",c.grand]);if(d.advanceReceived>0){lines.push(["Advance received",-d.advanceReceived],["Balance payable",c.balance])}
  $("pTotals").innerHTML=lines.map(([k,v])=>`<div class="total-line ${k==="Balance payable"?"balance-line":""}"><span>${k}</span><strong>₹ ${money(v)}</strong></div>`).join("")+`<div class="total-line grand"><span>Grand Total</span><strong>₹ ${money(c.grand)}</strong></div>`;
  $("pPayment").textContent=d.paymentInfo||"";$("pTerms").textContent=d.terms||"";
  $("pPaymentBlock").hidden=!d.showPayment;$("pTermsBlock").hidden=!d.showTerms;
  $("customerGstinWrap").hidden=!gst;$("placeSupplyWrap").hidden=!gst;$("supplyTypeWrap").hidden=!gst;$("supplierGstinWrap").hidden=!gst;
}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
function saveBill(){
  const d=getData();if(!d.invoiceNo||!d.customerName){toast("Enter invoice number and customer name first.");return}
  if(!d.items.length||d.items.every(i=>!i.description)){toast("Add at least one service description.");return}
  const bills=allBills(),idx=bills.findIndex(b=>b.id===d.id);
  if(idx>=0){d.revision=(bills[idx].revision||1)+1;d.createdAt=bills[idx].createdAt;bills[idx]=d}else{d.revision=1;d.createdAt=d.updatedAt;bills.unshift(d)}
  writeBills(bills);currentId=d.id;$("editStatus").textContent="Saved · Revision "+d.revision;toast("Bill saved on this device.");
}
function loadBill(id){
  const d=allBills().find(b=>b.id===id);if(!d)return;currentId=d.id;
  document.querySelector(`input[name="billMode"][value="${d.mode}"]`).checked=true;
  ["invoiceNo","invoiceDate","customerName","customerPhone","customerEmail","customerAddress","customerGstin","placeSupply","supplyType","supplierGstin","discount","gstRate","advanceReceived","paymentInfo","terms"].forEach(k=>$(k).value=d[k]??(k==="advanceReceived"?0:""));
  $("showPayment").checked=!!d.showPayment;$("showTerms").checked=!!d.showTerms;
  $("itemsEditor").innerHTML="";(d.items||[]).forEach(addItem);if(!d.items?.length)addItem();
  $("editStatus").textContent="Editing saved bill · Revision "+(d.revision||1);$("savedDialog").close();updatePreview();window.scrollTo({top:0,behavior:"smooth"});
}
function newBill(){
  currentId=null;["customerName","customerPhone","customerEmail","customerAddress","customerGstin","placeSupply","supplierGstin","paymentInfo","terms"].forEach(k=>$(k).value="");
  $("invoiceDate").value=today;$("discount").value=0;$("gstRate").value=18;$("advanceReceived").value=0;$("showPayment").checked=false;$("showTerms").checked=false;$("invoiceNo").value=nextInvoiceNumber();
  $("itemsEditor").innerHTML="";addItem();$("editStatus").textContent="New invoice";updatePreview();
}
function showSaved(){
  const list=$("savedList"),bills=allBills();
  list.innerHTML=bills.length?bills.map(b=>`<div class="saved-row"><div><strong>${escapeHtml(b.invoiceNo)}</strong><small>${escapeHtml(b.customerName)} · ${b.mode==="gst"?"GST":"Non-GST"} · ${b.invoiceDate||""}</small></div><div class="saved-actions"><button class="secondary" data-load="${b.id}">Open / Edit</button><button class="secondary" data-delete="${b.id}">Delete</button></div></div>`).join(""):"<p>No saved bills yet.</p>";
  list.querySelectorAll("[data-load]").forEach(x=>x.onclick=()=>loadBill(x.dataset.load));
  list.querySelectorAll("[data-delete]").forEach(x=>x.onclick=()=>{if(confirm("Delete this saved bill from this device? This cannot be undone.")){writeBills(allBills().filter(b=>b.id!==x.dataset.delete));showSaved();toast("Saved bill deleted.")}});
  $("savedDialog").showModal();
}
$("addItemBtn").onclick=()=>addItem();$("saveBtn").onclick=saveBill;$("previewBtn").onclick=()=>{updatePreview();toast("Preview updated.")};
$("printMode").onchange=()=>{document.documentElement.dataset.printMode=$("printMode").value};document.documentElement.dataset.printMode=$("printMode").value;
$("printBtn").onclick=()=>{document.documentElement.dataset.printMode=$("printMode").value;updatePreview();window.print()};
$("newBtn").onclick=newBill;$("savedBtn").onclick=showSaved;$("closeSaved").onclick=()=>$("savedDialog").close();
document.querySelectorAll('input[name="billMode"]').forEach(x=>x.onchange=updatePreview);
["invoiceNo","invoiceDate","customerName","customerPhone","customerEmail","customerAddress","customerGstin","placeSupply","supplyType","supplierGstin","discount","gstRate","advanceReceived","paymentInfo","terms"].forEach(k=>$(k).addEventListener("input",updatePreview));
["showPayment","showTerms"].forEach(k=>$(k).addEventListener("change",updatePreview));
addItem();updatePreview();
