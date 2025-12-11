  // ---------- Utilities ----------
  const $ = id => document.getElementById(id);
  const formatMoney = (v, cur) => (cur || '') + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const todayISO = () => {
   const d = new Date();
   const pad = n => n.toString().padStart(2, '0');
   return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };

  // Tab switching
  const tabInvoice = $('tab-invoice'), tabReceipt = $('tab-receipt');
  const panelInvoice = $('panel-invoice'), panelReceipt = $('panel-receipt');
  const invoicePreview = $('invoicePreview'), receiptPreview = $('receiptPreview');

  function showInvoiceTab() {
   tabInvoice.classList.add('active'); tabReceipt.classList.remove('active');
   panelInvoice.style.display = 'block'; panelReceipt.style.display = 'none';
   invoicePreview.style.display = 'block'; receiptPreview.style.display = 'none';
  }
  function showReceiptTab() {
   tabInvoice.classList.remove('active'); tabReceipt.classList.add('active');
   panelInvoice.style.display = 'none'; panelReceipt.style.display = 'block';
   invoicePreview.style.display = 'none'; receiptPreview.style.display = 'block';
  }
  tabInvoice.addEventListener('click', showInvoiceTab);
  tabReceipt.addEventListener('click', showReceiptTab);

  // ---------- Invoice logic ----------
  const itemsBody = $('itemsBody');
  const pItemsBody = $('pItemsBody');
  const invoiceNo = $('invoiceNo'), invoiceDate = $('invoiceDate'), billName = $('billName'), billAddress = $('billAddress'), companyName = $('companyName'), invoiceCurrency = $('invoiceCurrency'), taxRate = $('taxRate');
  const pInvoiceNo = $('pInvoiceNo'), pDate = $('pDate'), pDueDate = $('pDueDate'), pBillName = $('pBillName'), pBillAddress = $('pBillAddress'), pCompanyName = $('pCompanyName');
  const pSubtotal = $('pSubtotal'), pTax = $('pTax'), pTotal = $('pTotal'), pTaxRate = $('pTaxRate'), pNotes = $('pNotes');

  // Invoice seq storage
  function nextInvoiceNumber() {
   try {
    const key = 'sd_invoice_no_seq';
    let seq = parseInt(localStorage.getItem(key) || '1000', 10);
    seq += 1;
    localStorage.setItem(key, seq);
    return 'SD-' + seq;
   } catch (e) {
    return 'SD-' + Math.floor(Math.random() * 9000 + 1000);
   }
  }

  function addItemRow(desc = '', qty = 1, unit = 'pcs', amount = 0) {
   const tr = document.createElement('tr');
   tr.innerHTML = `
        <td><input class="desc" type="text" value="${escapeHtml(desc)}" style="width:100%"></td>
        <td><input class="qty" type="number" min="0" value="${qty}"></td>
        <td><input class="unit" type="text" value="${escapeHtml(unit)}"></td>
        <td><input class="amount" type="number" min="0" step="0.01" value="${amount}"></td>
        <td style="text-align:center"><button class="remove" title="Remove" style="background:transparent;border:none;color:var(--muted);cursor:pointer">✕</button></td>
      `;
   itemsBody.appendChild(tr);
   tr.querySelectorAll('input').forEach(el => el.addEventListener('input', refreshInvoicePreview));
   tr.querySelector('.remove').addEventListener('click', () => { tr.remove(); refreshInvoicePreview(); });
   refreshInvoicePreview();
  }

  function escapeHtml(text) {
   if (!text) return '';
   return String(text).replaceAll('"', '&quot;').replaceAll("'", '&#39;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  }

  function refreshInvoicePreview() {
   pInvoiceNo.textContent = invoiceNo.value || '—';
   pDate.textContent = invoiceDate.value || '';
   const d = invoiceDate.value ? new Date(invoiceDate.value) : new Date();
   const due = new Date(d.getTime() + 7 * 24 * 3600 * 1000);
   pDueDate.textContent = due.toISOString().slice(0, 10);

   pBillName.textContent = billName.value || 'Client';
   pBillAddress.textContent = billAddress.value || '';
   pCompanyName.textContent = companyName.value || 'SmartDev Forge';

   pItemsBody.innerHTML = '';
   const rows = Array.from(itemsBody.querySelectorAll('tr'));
   let subtotal = 0;
   rows.forEach(r => {
    const desc = r.querySelector('.desc').value || '';
    const qty = parseFloat(r.querySelector('.qty').value || '0');
    const unit = r.querySelector('.unit').value || '';
    const amount = parseFloat(r.querySelector('.amount').value || '0') || 0;
    const lineTotal = qty * amount;
    subtotal += lineTotal;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td style="padding:10px 6px">${desc}</td><td style="padding:10px 6px">${qty}</td><td style="padding:10px 6px">${unit}</td><td style="padding:10px 6px;text-align:right">${formatMoney(lineTotal, invoiceCurrency.value)}</td>`;
    pItemsBody.appendChild(tr);
   });
   const tax = (parseFloat(taxRate.value || '0') / 100) * subtotal;
   const total = subtotal + tax;
   pSubtotal.textContent = formatMoney(subtotal, invoiceCurrency.value);
   pTax.textContent = formatMoney(tax, invoiceCurrency.value);
   pTotal.textContent = formatMoney(total, invoiceCurrency.value);
   pTaxRate.textContent = parseFloat(taxRate.value || '0').toFixed(2);
   pNotes.textContent = 'Payment is due within 7 days. Thank you for your business.';
  }

  // actions
  $('addItem').addEventListener('click', (e) => { e.preventDefault(); addItemRow('New item', 1, 'pcs', 0); });
  $('clearItems').addEventListener('click', (e) => { e.preventDefault(); itemsBody.innerHTML = ''; refreshInvoicePreview(); });
  $('genInvoice').addEventListener('click', (e) => { e.preventDefault(); if (!invoiceNo.value) invoiceNo.value = nextInvoiceNumber(); if (!invoiceDate.value) invoiceDate.value = todayISO(); if (itemsBody.children.length === 0) addItemRow('Service', 1, 'project', 1000); refreshInvoicePreview(); invoicePreview.scrollIntoView({ behavior: 'smooth' }); });
  $('printInvoice').addEventListener('click', (e) => { e.preventDefault(); refreshInvoicePreview(); window.print(); });
  $('downloadInvoiceHTML').addEventListener('click', (e) => { e.preventDefault(); refreshInvoicePreview(); downloadHTMLCopy('invoice'); });
  $('resetInvoice').addEventListener('click', (e) => { e.preventDefault(); if (!confirm('Reset invoice form?')) return; invoiceNo.value = nextInvoiceNumber(); invoiceDate.value = todayISO(); billName.value = ''; billAddress.value = ''; companyName.value = 'SmartDev Forge'; invoiceCurrency.value = '$'; taxRate.value = '7.5'; itemsBody.innerHTML = ''; addItemRow('Website development', 1, 'project', 800); addItemRow('Maintenance (1 month)', 1, 'month', 200); refreshInvoicePreview(); });

  // init invoice defaults
  invoiceDate.value = todayISO();
  invoiceNo.value = nextInvoiceNumber();
  addItemRow('Website development (frontend + backend)', 1, 'project', 800);
  addItemRow('Performance audit & improvements', 1, 'project', 200);
  refreshInvoicePreview();

  // ---------- Receipt logic ----------
  const receiptNo = $('receiptNo'), receiptDate = $('receiptDate'), receiptCurrency = $('receiptCurrency'), paymentMethod = $('paymentMethod'), txnRef = $('txnRef'), recCustomerName = $('recCustomerName'), recCustomerEmail = $('recCustomerEmail'), recDescription = $('recDescription'), recAmount = $('recAmount'), recVat = $('recVat');
  const rReceiptNo = $('rReceiptNo'), rDate = $('rDate'), rMethod = $('rMethod'), rTxnRef = $('rTxnRef'), rCustomerName = $('rCustomerName'), rCustomerEmail = $('rCustomerEmail'), rDescription = $('rDescription'), rAmount = $('rAmount'), rVat = $('rVat'), rBalance = $('rBalance'), rFooterNote = $('rFooterNote');

  function nextReceiptNumber() {
   try {
    const key = 'sd_receipt_no_seq';
    let seq = parseInt(localStorage.getItem(key) || '2000', 10);
    seq += 1;
    localStorage.setItem(key, seq);
    return 'RC-' + seq;
   } catch (e) {
    return 'RC-' + Math.floor(Math.random() * 9000 + 1000);
   }
  }

  function refreshReceiptPreview() {
   rReceiptNo.textContent = receiptNo.value || '—';
   rDate.textContent = receiptDate.value || '';
   rMethod.textContent = paymentMethod.value || '—';
   rTxnRef.textContent = txnRef.value || '—';
   rCustomerName.textContent = recCustomerName.value || 'Customer';
   rCustomerEmail.textContent = recCustomerEmail.value || '';
   rDescription.textContent = recDescription.value || 'Payment';
   const amt = parseFloat(recAmount.value || '0') || 0;
   const vatIncluded = (recVat.value === 'yes');
   rAmount.textContent = formatMoney(amt, receiptCurrency.value);
   rVat.textContent = vatIncluded ? 'Yes' : 'No';
   // Balance placeholder — we leave as 0.00 (could be customized)
   rBalance.textContent = formatMoney(0, receiptCurrency.value);
   rFooterNote.textContent = 'This receipt is system-generated and valid without a signature.';
  }

  $('genReceipt').addEventListener('click', (e) => { e.preventDefault(); if (!receiptNo.value) receiptNo.value = nextReceiptNumber(); if (!receiptDate.value) receiptDate.value = todayISO(); refreshReceiptPreview(); receiptPreview.scrollIntoView({ behavior: 'smooth' }); });
  $('printReceipt').addEventListener('click', (e) => { e.preventDefault(); refreshReceiptPreview(); window.print(); });
  $('downloadReceiptHTML').addEventListener('click', (e) => { e.preventDefault(); refreshReceiptPreview(); downloadHTMLCopy('receipt'); });
  $('resetReceipt').addEventListener('click', (e) => { e.preventDefault(); if (!confirm('Reset receipt form?')) return; receiptNo.value = nextReceiptNumber(); receiptDate.value = todayISO(); receiptCurrency.value = '$'; paymentMethod.value = 'Bank Transfer'; txnRef.value = ''; recCustomerName.value = ''; recCustomerEmail.value = ''; recDescription.value = ''; recAmount.value = '0'; recVat.value = 'no'; refreshReceiptPreview(); });

  // init receipt defaults
  receiptDate.value = todayISO();
  receiptNo.value = nextReceiptNumber();
  refreshReceiptPreview();

  // Demo buttons
  $('demoInvoice').addEventListener('click', (e) => {
   invoiceNo.value = nextInvoiceNumber();
   invoiceDate.value = todayISO();
   invoiceCurrency.value = '₦';
   billName.value = 'Acme Ltd.';
   billAddress.value = 'Acme Ltd.\\n12 Commerce St.\\nLagos, Nigeria';
   companyName.value = 'SmartDev Forge';
   itemsBody.innerHTML = '';
   addItemRow('Landing page design', 1, 'project', 120000);
   addItemRow('Ecommerce integration', 1, 'project', 250000);
   taxRate.value = 7.5;
   refreshInvoicePreview();
   invoicePreview.scrollIntoView({ behavior: 'smooth' });
  });

  $('demoReceipt').addEventListener('click', (e) => {
   receiptNo.value = nextReceiptNumber();
   receiptDate.value = todayISO();
   receiptCurrency.value = '₦';
   paymentMethod.value = 'Bank Transfer';
   txnRef.value = 'TRX-2025-33521';
   recCustomerName.value = 'Acme Ltd.';
   recCustomerEmail.value = 'accounts@acme.com';
   recDescription.value = 'Payment for E-commerce integration';
   recAmount.value = 250000;
   recVat.value = 'no';
   refreshReceiptPreview();
   receiptPreview.scrollIntoView({ behavior: 'smooth' });
  });

  // live preview updates when editing main fields
  ['invoiceNo', 'invoiceDate', 'billName', 'billAddress', 'companyName', 'invoiceCurrency', 'taxRate']
   .forEach(id => { if ($(id)) $(id).addEventListener('input', refreshInvoicePreview); });
  ['receiptNo', 'receiptDate', 'receiptCurrency', 'paymentMethod', 'txnRef', 'recCustomerName', 'recCustomerEmail', 'recDescription', 'recAmount', 'recVat']
   .forEach(id => { if ($(id)) $(id).addEventListener('input', refreshReceiptPreview); });

  // ---------- Export HTML helper ----------
  function downloadHTMLCopy(type = 'invoice') {
   const preview = (type === 'invoice') ? invoicePreview : receiptPreview;
   // Clone to avoid including UI-only elements like remove buttons.
   const clone = preview.cloneNode(true);
   // Remove stamp rotation transform from clone for clarity? keep it.
   const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${type === 'invoice' ? 'Invoice' : 'Receipt'} ${(type === 'invoice' ? invoiceNo.value : receiptNo.value) || ''}</title>
<style>
  body{font-family:Inter,system-ui,Arial;padding:24px;background:#f7f7f7}
  .invoice, .receipt{background:#fff;padding:28px;border-radius:6px;max-width:820px;margin:0 auto;color:#111}
  .logo{width:56px;height:56px;border-radius:8px;background:linear-gradient(135deg,#d4af37,#c9a733);display:inline-flex;align-items:center;justify-content:center;font-weight:700;color:#070707}
  table{width:100%;border-collapse:collapse;margin-top:12px}
  table th, table td{padding:8px;border-bottom:1px solid #eee;text-align:left}
  .stamp{width:84px;height:84px;border-radius:8px;background:linear-gradient(135deg,#d4af37,#c9a733);display:flex;align-items:center;justify-content:center;font-weight:900;color:#070707;margin-top:18px}
  footer{margin-top:18px;color:#555;font-size:13px}
</style>
</head>
<body>
${clone.outerHTML}
</body></html>`;
   const blob = new Blob([html], { type: 'text/html' });
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = `${type === 'invoice' ? 'invoice' : 'receipt'}-${(type === 'invoice' ? invoiceNo.value : receiptNo.value) || 'doc'}.html`;
   document.body.appendChild(a);
   a.click();
   a.remove();
   URL.revokeObjectURL(url);
  }

  // ensure preview sync on load
  refreshInvoicePreview();
  refreshReceiptPreview();
