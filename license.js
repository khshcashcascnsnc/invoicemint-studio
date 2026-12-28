// Hệ thống bảo vệ bản quyền InvoiceMint qua Gumroad API v2 (Giới hạn cứng 2 thiết bị / Key)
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
