// Cấu hình xác thực bản quyền tự động Gumroad API cho InvoiceMint Studio
window.INVOICEMINT_CONFIG = {
  brandName: "InvoiceMint Studio",
  maxDevicesPerKey: 2,

  webLicense: {
    gumroadProductId: "",
    gumroadPermalink: "invoicemint-web-pro",
    checkoutUrl: "https://tantrum46.gumroad.com/l/invoicemint-web-pro",
    priceLabel: "$9"
  },

  appLicense: {
    gumroadProductId: "",
    gumroadPermalink: "invoicemint-app-pro",
    checkoutUrl: "https://tantrum46.gumroad.com/l/invoicemint-app-pro",
    priceLabel: "$9"
  },

  bundleLicense: {
    gumroadProductId: "",
    gumroadPermalink: "invoicemint-bundle-pro",
    checkoutUrl: "https://tantrum46.gumroad.com/l/invoicemint-bundle-pro",
    priceLabel: "$15"
  }
};
