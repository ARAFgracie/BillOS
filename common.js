/* ============================================================
   BillOS shared helpers (load with <script src="common.js">)
   - Payment string parsing (single and split tenders)
   - Method labels
   - Receipt markup + thermal-style printing
   Split payments are stored in invoices.payment_method as:
     SPLIT:cash=500.00,BKASH=300.00
   Single payments keep the old format: cash / BKASH / BRAC ...
   ============================================================ */
(function () {
  "use strict";

  var LABELS = { CASH: "Cash", BKASH: "bKash", NOGOD: "Nagad", NAGAD: "Nagad" };

  function methodLabel(raw) {
    var u = String(raw || "cash").trim().toUpperCase();
    return LABELS[u] || u;
  }

  // Returns [{ method: "Cash", amount: 500 }, ...] for any invoice row
  function parsePayments(inv) {
    var pm = String((inv && inv.payment_method) || "cash").trim();
    var total = Number(inv && inv.total_amount) || 0;
    if (pm.toUpperCase().indexOf("SPLIT:") === 0) {
      var body = pm.slice(6);
      var out = [];
      body.split(",").forEach(function (part) {
        var bits = part.split("=");
        if (bits.length === 2) out.push({ method: methodLabel(bits[0]), amount: Number(bits[1]) || 0 });
      });
      if (out.length) return out;
    }
    return [{ method: methodLabel(pm), amount: total }];
  }

  function paymentSummaryLabel(inv) {
    return parsePayments(inv).map(function (p) { return p.method; }).join(" + ");
  }

  function buildPaymentString(tenders) {
    // tenders: [{ method: "cash"|"BKASH"|..., amount }]
    var merged = {};
    var order = [];
    tenders.forEach(function (t) {
      var key = String(t.method);
      if (!(key in merged)) { merged[key] = 0; order.push(key); }
      merged[key] += Number(t.amount) || 0;
    });
    if (order.length === 1) return order[0];
    return "SPLIT:" + order.map(function (k) { return k + "=" + merged[k].toFixed(2); }).join(",");
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function money(n) { return (Number(n) || 0).toFixed(2); }

  var STYLE_ID = "billos-receipt-style";
  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent =
      ".rcpt{font-family:'Courier New',monospace;font-size:12px;color:#111;background:#fff;padding:14px 12px;line-height:1.45;}" +
      ".rcpt .r-center{text-align:center;}" +
      ".rcpt .r-shop{font-size:15px;font-weight:800;letter-spacing:.3px;}" +
      ".rcpt .r-sub{font-size:10.5px;color:#444;}" +
      ".rcpt hr{border:0;border-top:1px dashed #555;margin:8px 0;}" +
      ".rcpt table{width:100%;border-collapse:collapse;}" +
      ".rcpt th{font-size:10px;text-align:left;border-bottom:1px solid #111;padding:2px 0;}" +
      ".rcpt td{padding:2px 0;vertical-align:top;}" +
      ".rcpt .r-num{text-align:right;white-space:nowrap;}" +
      ".rcpt .r-row{display:flex;justify-content:space-between;}" +
      ".rcpt .r-total{font-size:14px;font-weight:800;}" +
      ".rcpt .r-void{border:2px solid #b91c1c;color:#b91c1c;font-weight:800;text-align:center;padding:3px;margin:6px 0;letter-spacing:3px;}" +
      "#billos-receipt-print{display:none;}" +
      "@media print{" +
      "body>*:not(#billos-receipt-print){display:none !important;}" +
      "#billos-receipt-print{display:block !important;width:76mm;margin:0 auto;}" +
      "@page{size:80mm auto;margin:2mm;}" +
      "}";
    document.head.appendChild(st);
  }

  // data: { shopName, billNo, date, cashier, items:[{name,qty,unit,price,total}],
  //         subtotal, discount, total, payments:[{method,amount}], tendered, change, voided }
  function receiptHtml(d) {
    var date = d.date instanceof Date ? d.date : new Date(d.date || Date.now());
    var dateStr = date.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    var rows = (d.items || []).map(function (it) {
      return "<tr><td>" + esc(it.name) + "<br><span class='r-sub'>" + esc(it.qty) + (it.unit ? " " + esc(it.unit) : "") +
        " x " + money(it.price) + "</span></td><td class='r-num'>" + money(it.total) + "</td></tr>";
    }).join("");
    var pays = (d.payments || []).map(function (p) {
      return "<div class='r-row'><span>" + esc(p.method) + "</span><span>" + money(p.amount) + "</span></div>";
    }).join("");
    var html = "<div class='rcpt'>" +
      "<div class='r-center r-shop'>" + esc(d.shopName || "BillOS") + "</div>" +
      "<div class='r-center r-sub'>SALES RECEIPT</div><hr>" +
      "<div class='r-row'><span>Bill</span><span>#" + esc(d.billNo || "") + "</span></div>" +
      "<div class='r-row'><span>Date</span><span>" + esc(dateStr) + "</span></div>" +
      (d.cashier ? "<div class='r-row'><span>Cashier</span><span>" + esc(d.cashier) + "</span></div>" : "") +
      (d.voided ? "<div class='r-void'>VOID</div>" : "") +
      "<hr><table><thead><tr><th>Item</th><th class='r-num'>Amount</th></tr></thead><tbody>" + rows + "</tbody></table><hr>" +
      (d.discount > 0.004 ? "<div class='r-row'><span>Subtotal</span><span>" + money(d.subtotal) + "</span></div>" +
        "<div class='r-row'><span>Discount</span><span>-" + money(d.discount) + "</span></div>" : "") +
      "<div class='r-row r-total'><span>TOTAL</span><span>" + money(d.total) + "</span></div><hr>" +
      pays +
      (d.tendered != null && d.tendered > 0 ? "<div class='r-row'><span>Received</span><span>" + money(d.tendered) + "</span></div>" : "") +
      (d.change > 0.004 ? "<div class='r-row'><span>Change</span><span>" + money(d.change) + "</span></div>" : "") +
      "<hr><div class='r-center r-sub'>Thank you for shopping with us</div>" +
      "<div class='r-center r-sub'>BillOS Data System</div></div>";
    return html;
  }

  // Prints through the browser's print dialog. Receipt printers that are set to
  // "open cash drawer on print" in their driver will pulse the drawer here.
  function printReceipt(d) {
    ensureStyle();
    var host = document.getElementById("billos-receipt-print");
    if (!host) {
      host = document.createElement("div");
      host.id = "billos-receipt-print";
      document.body.appendChild(host);
    }
    host.innerHTML = receiptHtml(d);
    return new Promise(function (resolve) {
      setTimeout(function () { try { window.print(); } catch (e) {} resolve(); }, 80);
    });
  }

  ensureStyle();
  window.BillOS = {
    methodLabel: methodLabel,
    parsePayments: parsePayments,
    paymentSummaryLabel: paymentSummaryLabel,
    buildPaymentString: buildPaymentString,
    receiptHtml: receiptHtml,
    printReceipt: printReceipt,
    esc: esc
  };
})();
