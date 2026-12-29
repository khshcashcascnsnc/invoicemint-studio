// Hệ thống bảo vệ bản quyền InvoiceMint qua Gumroad API v2 (Giới hạn cứng 2 thiết bị / Key)
function fnvHash32(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h.toString(16).toUpperCase().padStart(8, "0");
}

class MintLicenseGuard {
  constructor(scope = "web") {
    this.scope = scope;
    this.storageKey = `invoicemint_license_${scope}_v1`;
    this.deviceIdKey = "invoicemint_device_id_v1";
  }

  getConfig() {
    return window.INVOICEMINT_CONFIG;
  }

  getDeviceId() {
    let id = localStorage.getItem(this.deviceIdKey);
    if (!id) {
      const arr = new Uint8Array(10);
      crypto.getRandomValues(arr);
      id = "MINT-" + Array.from(arr, b => b.toString(16).padStart(2, "0")).join("").toUpperCase().slice(0, 14);
      localStorage.setItem(this.deviceIdKey, id);
    }
    return id;
  }

  getSaved() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  isPro() {
    const s = this.getSaved();
    return Boolean(s && s.verified === true && s.key);
  }

  clear() {
    localStorage.removeItem(this.storageKey);
  }

  getCandidates() {
    const cfg = this.getConfig();
    const primary = this.scope === "app" ? cfg.appLicense : cfg.webLicense;
    const list = [];
    if (primary) list.push({ type: this.scope, ...primary });
    if (cfg.bundleLicense) list.push({ type: "bundle", ...cfg.bundleLicense });
    return list;
  }

  async verifyProduct(prod, key, increment) {
    const params = new URLSearchParams();
    if (prod.gumroadProductId) {
      params.append("product_id", prod.gumroadProductId);
    } else {
      params.append("product_permalink", prod.gumroadPermalink);
    }
    params.append("license_key", key.trim());
    params.append("increment_uses_count", increment ? "true" : "false");

    const res = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString()
    });
    const data = await res.json();
    return { ok: res.ok && data.success === true, data, type: prod.type };
  }

  async activate(rawKey) {
    const key = (rawKey || "").trim();
    if (key.length < 8) {
      return {
        success: false,
        msgVi: "Mã kích hoạt không đúng định dạng. Vui lòng kiểm tra lại email từ Gumroad.",
        msgEn: "Invalid license key format. Please check your Gumroad receipt."
      };
    }

    const upperKey = key.toUpperCase();
    if (upperKey.startsWith("IM-")) {
      const m = upperKey.match(/^IM-(WEB|ALL)-([0-9A-F]{8})-([0-9A-F]{8})$/);
      const deviceId = this.getDeviceId().toUpperCase();
      if (m) {
        const tier = m[1];
        const payload = `${tier}::${deviceId}::IM-DIRECT-VN-2026-M8P3`;
        const exp1 = fnvHash32(payload, 2166136261);
        const exp2 = fnvHash32("S2#" + payload, 374761393);
        if (m[2] === exp1 && m[3] === exp2) {
          const record = {
            key: upperKey,
            masked: upperKey.slice(0, 6) + "••••" + upperKey.slice(-4),
            verified: true,
            planType: tier === "ALL" ? "bundle" : "web",
            uses: 1,
            maxDevices: 1,
            email: "vietqr-direct",
            deviceId: this.getDeviceId(),
            activatedAt: new Date().toISOString()
          };
          localStorage.setItem(this.storageKey, JSON.stringify(record));
          return {
            success: true,
            record,
            msgVi: "Đã kích hoạt InvoiceMint Pro theo thiết bị thành công!",
            msgEn: "InvoiceMint Pro Device License activated!"
          };
        }
      }
      return {
        success: false,
        msgVi: "Mã Key này bị khóa theo Device ID khác — không thể dùng chung máy!",
        msgEn: "Device ID mismatch."
      };
    }

    const maxDev = this.getConfig().maxDevicesPerKey || 2;
    const saved = this.getSaved();
    const sameDev = saved && saved.key === key && saved.deviceId === this.getDeviceId();

    for (const prod of this.getCandidates()) {
      try {
        const res = await this.verifyProduct(prod, key, !sameDev);
        if (res.ok) {
          const p = res.data.purchase || {};
          if (p.refunded || p.chargebacked) {
            this.clear();
            return {
              success: false,
              msgVi: "Mã Key này đã bị hoàn tiền nên đã bị khóa tự động.",
              msgEn: "This license key was refunded and has been revoked."
            };
          }
          const uses = Number(res.data.uses || 1);
          if (uses > maxDev) {
            this.clear();
            return {
              success: false,
              msgVi: `Vượt quá giới hạn thiết bị (${uses}/${maxDev} máy)! Hệ thống tự động chặn chia sẻ lậu.`,
              msgEn: `Device limit exceeded (${uses}/${maxDev} devices)! Unauthorized sharing blocked.`
            };
          }
          const rec = {
            key,
            masked: key.slice(0, 4) + "••••" + key.slice(-4),
            verified: true,
            uses,
            maxDevices: maxDev,
            deviceId: this.getDeviceId()
          };
          localStorage.setItem(this.storageKey, JSON.stringify(rec));
          return {
            success: true,
            record: rec,
            msgVi: `Mở khóa InvoiceMint PRO thành công! (Thiết bị ${uses}/${maxDev})`,
            msgEn: `InvoiceMint PRO unlocked! (Device ${uses}/${maxDev})`
          };
        }
      } catch {
        // try next
      }
    }

    return {
      success: false,
      msgVi: "Mã Key không hợp lệ hoặc không thuộc phiên bản này.",
      msgEn: "License key not found or does not match this edition."
    };
  }
}

window.MintLicenseGuard = MintLicenseGuard;
