(function () {
  const guard = new window.MintLicenseGuard("web");

  const THEMES = [
    { id: "emerald", name: "Mint Clean", pro: false, primary: "#059669", bg: "#ffffff", text: "#0f172a", headBg: "#ecfdf5" },
    { id: "slate", name: "Classic Slate", pro: false, primary: "#334155", bg: "#ffffff", text: "#0f172a", headBg: "#f1f5f9" },
    { id: "stripe", name: "Indigo SaaS", pro: true, primary: "#4f46e5", bg: "#ffffff", text: "#1e1b4b", headBg: "#eef2ff" },
    { id: "gold", name: "Executive Gold", pro: true, primary: "#b45309", bg: "#fffbeb", text: "#1c1917", headBg: "#fef3c7" },
    { id: "dark", name: "Dark Agency", pro: true, primary: "#38bdf8", bg: "#0f172a", text: "#f8fafc", headBg: "#1e293b" },
    { id: "ruby", name: "Swiss Crimson", pro: true, primary: "#e11d48", bg: "#ffffff", text: "#0f172a", headBg: "#ffe4e6" }
  ];

  const state = {
    lang: "vi",
    themeId: "emerald",
    items: [
      { desc: "Full-Stack Web Application Development", qty: 1, price: 850 },
      { desc: "UI/UX Design System & Responsive Layout", qty: 1, price: 350 },
      { desc: "Deployment, SEO & Performance Optimization", qty: 1, price: 200 }
    ],
    hasSignature: false
  };

  const invCanvas = document.getElementById("invoiceCanvas");
  const sigCanvas = document.getElementById("sigPad");
  const sigCtx = sigCanvas.getContext("2d");

  function fmtMoney(amount, curr) {
    const num = Number(amount || 0);
    if (curr === "VND") {
      return Math.round(num).toLocaleString("vi-VN") + " ₫";
    }
    const sym = curr === "EUR" ? "€" : curr === "GBP" ? "£" : "$";
    return sym + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function renderItemsEditor() {
    const box = document.getElementById("itemsList");
    box.innerHTML = "";
    state.items.forEach((it, idx) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `
        <input class="inp it-desc" value="${it.desc.replace(/"/g, "&quot;")}" placeholder="Mô tả hạng mục" />
        <input type="number" class="inp it-qty" value="${it.qty}" min="1" />
        <input type="number" class="inp it-price" value="${it.price}" min="0" step="any" />
        <button type="button" class="del-item" title="Xóa">✕</button>
      `;
      row.querySelector(".it-desc").oninput = e => { it.desc = e.target.value; drawInvoice(invCanvas, 1); };
      row.querySelector(".it-qty").oninput = e => { it.qty = Number(e.target.value || 0); drawInvoice(invCanvas, 1); };
      row.querySelector(".it-price").oninput = e => { it.price = Number(e.target.value || 0); drawInvoice(invCanvas, 1); };
      row.querySelector(".del-item").onclick = () => {
        if (state.items.length > 1) {
          state.items.splice(idx, 1);
          renderItemsEditor();
          drawInvoice(invCanvas, 1);
        }
      };
      box.appendChild(row);
    });
  }

  document.getElementById("addItemBtn").onclick = () => {
    state.items.push({ desc: "Consulting / Custom Feature", qty: 1, price: 150 });
    renderItemsEditor();
    drawInvoice(invCanvas, 1);
  };

  function renderThemes() {
    const grid = document.getElementById("themeGrid");
    grid.innerHTML = "";
    const pro = guard.isPro();
    THEMES.forEach(t => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-chip" + (state.themeId === t.id ? " active" : "");
      btn.innerHTML = `<span>${t.name}</span><span>${t.pro && !pro ? "🔒" : "●"}</span>`;
      btn.onclick = () => {
        if (t.pro && !guard.isPro()) {
          toast("Giao diện Executive này cần mở khóa License Key PRO!");
          openModal();
          return;
        }
        state.themeId = t.id;
        renderThemes();
        drawInvoice(invCanvas, 1);
      };
      grid.appendChild(btn);
    });
  }

  function drawInvoice(target, scale, forceWatermark) {
    const isPro = guard.isPro();
    const showWm = forceWatermark !== undefined ? forceWatermark : !isPro;
    const theme = THEMES.find(t => t.id === state.themeId) || THEMES[0];
    const isDark = theme.id === "dark";

    const W = 900;
    const H = 1160;
    target.width = Math.round(W * scale);
    target.height = Math.round(H * scale);
    const c = target.getContext("2d");
    c.save();
    c.scale(scale, scale);

    // Paper background
    c.fillStyle = theme.bg;
    c.fillRect(0, 0, W, H);

    // Top Accent Banner
    c.fillStyle = theme.primary;
    c.fillRect(0, 0, W, 14);

    c.fillStyle = theme.headBg;
    c.fillRect(0, 14, W, 165);

    const docType = document.getElementById("docType").value;
    const curr = document.getElementById("currencySel").value;
    const invNo = document.getElementById("invNo").value;
    const invDate = document.getElementById("invDate").value;

    // Brand / Title
    c.fillStyle = theme.primary;
    c.font = "900 38px Segoe UI, sans-serif";
    c.fillText(docType, 60, 88);

    c.fillStyle = isDark ? "#94a3b8" : "#475569";
    c.font = "600 15px Segoe UI, sans-serif";
    c.fillText(`No: ${invNo}`, 60, 122);
    c.fillText(`Date: ${invDate}`, 60, 146);

    // Status Stamp
    c.textAlign = "right";
    c.fillStyle = theme.text;
    c.font = "bold 20px Segoe UI, sans-serif";
    const fromLines = document.getElementById("fromInfo").value.split("\n");
    c.fillText(fromLines[0] || "Your Business", W - 60, 82);
    c.font = "14px Segoe UI, sans-serif";
    c.fillStyle = isDark ? "#94a3b8" : "#64748b";
    if (fromLines[1]) c.fillText(fromLines[1], W - 60, 108);
    if (fromLines[2]) c.fillText(fromLines[2], W - 60, 130);
    c.textAlign = "left";

    // From & Bill To Blocks
    c.fillStyle = theme.primary;
    c.font = "bold 13px Segoe UI, sans-serif";
    c.fillText("FROM", 60, 228);
    c.fillText("BILL TO", 480, 228);

    c.fillStyle = theme.text;
    c.font = "15px Segoe UI, sans-serif";
    fromLines.forEach((l, i) => c.fillText(l, 60, 254 + i * 23));

    const toLines = document.getElementById("toInfo").value.split("\n");
    toLines.forEach((l, i) => c.fillText(l, 480, 254 + i * 23));

    // Table Header
    const tableY = 365;
    c.fillStyle = theme.primary;
    c.fillRect(60, tableY, W - 120, 42);

    c.fillStyle = "#ffffff";
    c.font = "bold 13px Segoe UI, sans-serif";
    c.fillText("DESCRIPTION", 78, tableY + 26);
    c.textAlign = "center";
    c.fillText("QTY", 560, tableY + 26);
    c.textAlign = "right";
    c.fillText("UNIT PRICE", 700, tableY + 26);
    c.fillText("AMOUNT", W - 78, tableY + 26);
    c.textAlign = "left";

    // Table Rows
    let curY = tableY + 42;
    let subtotal = 0;

    state.items.forEach((it, idx) => {
      const lineTotal = (Number(it.qty) || 0) * (Number(it.price) || 0);
      subtotal += lineTotal;

      if (idx % 2 === 1) {
        c.fillStyle = isDark ? "rgba(255,255,255,0.03)" : "#f8fafc";
        c.fillRect(60, curY, W - 120, 48);
      }

      c.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "#e2e8f0";
      c.beginPath();
      c.moveTo(60, curY + 48);
      c.lineTo(W - 60, curY + 48);
      c.stroke();

      c.fillStyle = theme.text;
      c.font = "15px Segoe UI, sans-serif";
      c.fillText((it.desc || "").slice(0, 56), 78, curY + 30);

      c.textAlign = "center";
      c.fillText(String(it.qty), 560, curY + 30);

      c.textAlign = "right";
      c.fillText(fmtMoney(it.price, curr), 700, curY + 30);
      c.font = "bold 15px Segoe UI, sans-serif";
      c.fillText(fmtMoney(lineTotal, curr), W - 78, curY + 30);
      c.textAlign = "left";

      curY += 48;
    });

    // Totals Calculation
    const discountPct = Number(document.getElementById("discountInput").value || 0);
    const taxPct = Number(document.getElementById("taxInput").value || 0);
    const discountAmt = subtotal * (discountPct / 100);
    const afterDiscount = subtotal - discountAmt;
    const taxAmt = afterDiscount * (taxPct / 100);
    const grandTotal = afterDiscount + taxAmt;

    const sumY = Math.max(curY + 36, 680);
    const sumX = 520;

    c.font = "15px Segoe UI, sans-serif";
    c.fillStyle = isDark ? "#cbd5e1" : "#475569";
    c.fillText("Subtotal:", sumX, sumY);
    c.textAlign = "right";
    c.fillText(fmtMoney(subtotal, curr), W - 78, sumY);

    c.textAlign = "left";
    c.fillText(`Discount (${discountPct}%):`, sumX, sumY + 30);
    c.textAlign = "right";
    c.fillText("-" + fmtMoney(discountAmt, curr), W - 78, sumY + 30);

    c.textAlign = "left";
    c.fillText(`Tax / VAT (${taxPct}%):`, sumX, sumY + 60);
    c.textAlign = "right";
    c.fillText(fmtMoney(taxAmt, curr), W - 78, sumY + 60);

    c.fillStyle = theme.primary;
    c.fillRect(sumX - 16, sumY + 82, W - 60 - (sumX - 16), 52);

    c.fillStyle = "#ffffff";
    c.textAlign = "left";
    c.font = "bold 17px Segoe UI, sans-serif";
    c.fillText("TOTAL DUE", sumX, sumY + 114);
    c.textAlign = "right";
    c.font = "900 21px Segoe UI, sans-serif";
    c.fillText(fmtMoney(grandTotal, curr), W - 76, sumY + 115);
    c.textAlign = "left";

    // Payment Notes
    const notesY = 900;
    c.fillStyle = theme.primary;
    c.font = "bold 13px Segoe UI, sans-serif";
    c.fillText("PAYMENT INSTRUCTIONS & NOTES", 60, notesY);

    c.fillStyle = isDark ? "#cbd5e1" : "#475569";
    c.font = "14px Segoe UI, sans-serif";
    const noteStr = document.getElementById("paymentNotes").value || "";
    wrapText(c, noteStr, 60, notesY + 26, 440, 22);

    // Pro Authorized Signature
    if (isPro && state.hasSignature) {
      c.drawImage(sigCanvas, W - 310, notesY - 12, 230, 64);
    }
    c.strokeStyle = isDark ? "#475569" : "#cbd5e1";
    c.beginPath();
    c.moveTo(W - 310, notesY + 62);
    c.lineTo(W - 60, notesY + 62);
    c.stroke();
    c.fillStyle = isDark ? "#94a3b8" : "#64748b";
    c.font = "12px Segoe UI, sans-serif";
    c.textAlign = "center";
    c.fillText("Authorized Signature", W - 185, notesY + 80);
    c.textAlign = "left";

    // Anti-Theft Diagonal Security Grid when Locked (Zero Free Usage!)
    if (showWm) {
      c.save();
      c.translate(W / 2, H / 2);
      c.rotate(-Math.PI / 6);
      c.font = "900 28px Segoe UI, sans-serif";
      c.fillStyle = "rgba(220, 38, 38, 0.24)";
      c.textAlign = "center";
      for (let gy = -H; gy <= H; gy += 135) {
        c.fillText("🔒 LOCKED DEMO • BUY LICENSE KEY AT TANTRUM46.GUMROAD.COM", 0, gy);
      }
      c.restore();

      c.save();
      c.fillStyle = "#b91c1c";
      c.fillRect(0, H - 56, W, 56);
      c.fillStyle = "#ffffff";
      c.font = "bold 15px Segoe UI, sans-serif";
      c.textAlign = "center";
      c.fillText("🔒 BẢN XEM TRƯỚC ĐANG KHÓA • MUA & NHẬP LICENSE KEY ĐỂ XUẤT HÓA ĐƠN CHÍNH THỨC", W / 2, H - 22);
      c.restore();
    }

    c.restore();
  }

  function wrapText(c, text, x, y, maxW, lh) {
    const words = text.split(" ");
    let line = "", cy = y;
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i] + " ";
      if (c.measureText(test).width > maxW && i > 0) {
        c.fillText(line, x, cy);
        line = words[i] + " ";
        cy += lh;
      } else {
        line = test;
      }
    }
    c.fillText(line, x, cy);
  }

  // Signature Pad Events (Pro Gated)
  let signing = false;
  sigCtx.strokeStyle = "#0f172a";
  sigCtx.lineWidth = 2.4;
  sigCtx.lineCap = "round";

  sigCanvas.addEventListener("mousedown", e => {
    if (!guard.isPro()) {
      toast("Chữ ký điện tử tay thuộc gói PRO Key!");
      openModal();
      return;
    }
    signing = true;
    const r = sigCanvas.getBoundingClientRect();
    sigCtx.beginPath();
    sigCtx.moveTo((e.clientX - r.left) * (sigCanvas.width / r.width), (e.clientY - r.top) * (sigCanvas.height / r.height));
  });
  window.addEventListener("mousemove", e => {
    if (!signing) return;
    const r = sigCanvas.getBoundingClientRect();
    sigCtx.lineTo((e.clientX - r.left) * (sigCanvas.width / r.width), (e.clientY - r.top) * (sigCanvas.height / r.height));
    sigCtx.stroke();
    state.hasSignature = true;
    drawInvoice(invCanvas, 1);
  });
  window.addEventListener("mouseup", () => { signing = false; });

  document.getElementById("clearSigBtn").onclick = () => {
    sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
    state.hasSignature = false;
    drawInvoice(invCanvas, 1);
  };

  // Input listeners
  ["docType", "currencySel", "invNo", "invDate", "fromInfo", "toInfo", "taxInput", "discountInput", "paymentNotes"].forEach(id => {
    document.getElementById(id).addEventListener("input", () => drawInvoice(invCanvas, 1));
    document.getElementById(id).addEventListener("change", () => drawInvoice(invCanvas, 1));
  });

  // Block Right-Click Save & Drag on Invoice Canvas when Locked
  invCanvas.addEventListener("contextmenu", e => {
    if (!guard.isPro()) {
      e.preventDefault();
      toast("🔒 Bạn cần mua và nhập License Key để lưu hóa đơn!");
      openModal();
    }
  });
  invCanvas.addEventListener("dragstart", e => e.preventDefault());

  // Exports (100% Paid License Key Required)
  function exportPng(scale, wm, tag) {
    const out = document.createElement("canvas");
    drawInvoice(out, scale, wm);
    const a = document.createElement("a");
    a.download = `invoicemint-${tag}-${Date.now()}.png`;
    a.href = out.toDataURL("image/png");
    a.click();
  }

  document.getElementById("dlProPngBtn").onclick = () => {
    if (!guard.isPro()) {
      toast("🔒 Vui lòng mua và nhập License Key để xuất hóa đơn 4K!");
      openModal();
      return;
    }
    exportPng(2.2, false, "4k-official");
    toast("✦ Đã xuất hóa đơn 4K chính thức!");
  };

  document.getElementById("printPdfBtn").onclick = () => {
    if (!guard.isPro()) {
      toast("🔒 Vui lòng mua và nhập License Key để In / Xuất PDF!");
      openModal();
      return;
    }
    const out = document.createElement("canvas");
    drawInvoice(out, 2, false);
    const dataUrl = out.toDataURL("image/png");
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(`<html><head><title>Print Invoice</title><style>body{margin:0;display:flex;justify-content:center}img{max-width:100%;height:auto}</style></head><body><img src="${dataUrl}" onload="window.print()"/></body></html>`);
      win.document.close();
    }
  };

  // Sync UI
  function syncUI() {
    const isPro = guard.isPro();
    const saved = guard.getSaved();
    const pill = document.getElementById("licenseBtn");
    const statusTxt = document.getElementById("licenseStatusTxt");
    const notice = document.getElementById("modeNotice");

    if (isPro && saved) {
      pill.classList.add("is-pro");
      statusTxt.textContent = `PRO ACTIVE (${saved.uses}/${saved.maxDevices})`;
      notice.textContent = "✓ Bản PRO Chính Thức (4K • Đã gỡ Watermark & Mở khóa Chữ ký)";
      notice.classList.add("pro");
      document.getElementById("activeLicenseBanner").classList.remove("hidden");
      document.getElementById("maskedKeyTxt").textContent = saved.masked;
      document.getElementById("devUsedTxt").textContent = `${saved.uses}/${saved.maxDevices} máy`;
    } else {
      pill.classList.remove("is-pro");
      statusTxt.textContent = "🔒 ĐANG KHÓA • Nhập Key";
      notice.textContent = "🔒 Đang khóa xuất file • Cần nhập License Key";
      notice.classList.remove("pro");
      document.getElementById("activeLicenseBanner").classList.add("hidden");
      if (THEMES.find(t => t.id === state.themeId)?.pro) state.themeId = "emerald";
    }

    const cfg = guard.getConfig();
    document.getElementById("buyWebBtn").href = cfg.webLicense.checkoutUrl;
    document.getElementById("buyAppBtn").href = cfg.appLicense.checkoutUrl;
    document.getElementById("buyBundleBtn").href = cfg.bundleLicense.checkoutUrl;
    document.getElementById("devIdTxt").textContent = "Device ID: " + guard.getDeviceId();

    renderThemes();
    drawInvoice(invCanvas, 1);
  }

  // Modal
  const modal = document.getElementById("keyModal");
  const msg = document.getElementById("keyMsg");
  function openModal() { msg.classList.add("hidden"); modal.classList.remove("hidden"); }
  document.getElementById("licenseBtn").onclick = openModal;
  document.getElementById("closeModalBtn").onclick = () => modal.classList.add("hidden");

  document.getElementById("verifyKeyBtn").onclick = async () => {
    const btn = document.getElementById("verifyKeyBtn");
    btn.disabled = true;
    btn.textContent = "Đang kiểm tra với Gumroad...";
    const res = await guard.activate(document.getElementById("keyInput").value);
    btn.disabled = false;
    btn.textContent = "Xác thực & Mở khóa Pro";
    msg.className = "key-msg " + (res.success ? "ok" : "err");
    msg.textContent = state.lang === "vi" ? res.msgVi : res.msgEn;
    if (res.success) {
      document.getElementById("keyInput").value = "";
      syncUI();
      toast("🎉 Đã kích hoạt InvoiceMint PRO!");
    }
  };

  document.getElementById("removeKeyBtn").onclick = () => {
    guard.clear();
    syncUI();
  };

  document.getElementById("langBtn").onclick = () => {
    state.lang = state.lang === "vi" ? "en" : "vi";
    document.querySelector('[data-i18n="hero_h1"]').textContent = state.lang === "en"
      ? "Create Executive Invoices, Quotes & E-Signatures in 30 Seconds"
      : "Tạo Hóa Đơn, Báo Giá & Chữ Ký Điện Tử Chuyên Nghiệp Trong 30 Giây";
  };

  let tmr = null;
  function toast(txt) {
    const el = document.getElementById("toast");
    el.textContent = txt;
    el.classList.remove("hidden");
    clearTimeout(tmr);
    tmr = setTimeout(() => el.classList.add("hidden"), 3000);
  }

  renderItemsEditor();
  syncUI();
})();
