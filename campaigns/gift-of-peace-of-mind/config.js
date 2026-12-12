/**
 * Youtopia Life × BURG Design — "The Gift of Peace of Mind"
 * Christmas campaign parameters for the IROAD X10-PRO (128GB).
 *
 * This file is the only place to change commercial terms, assets,
 * the checkout URL, and the promo code. The page reads it at runtime.
 *
 * Confirmed figures (IROAD Australia / iroadau.com.au) may be edited
 * here if the published price changes. Unconfirmed terms stay null
 * until Adam and Steve confirm them. Do not invent those values.
 *
 * Launch, once everything below is confirmed:
 *   1. Set stagingMode to false.
 *   2. Remove the staging banner and the noindex robots tag in index.html
 *      (scripts/check-burg-campaign.py keeps the three in step).
 *   3. Set checkoutUrl to the tracked https URL.
 *   4. Replace promo.code, set promo.confirmed to true, and set
 *      promo.queryParam to the parameter BURG expects (or leave it null
 *      if the code is copy-only).
 *   5. Set comparativePricingApproved only with permission to show $999.
 *   6. Point assets.heroImage and assets.partnerLogo at authorised files.
 *   7. Add the canonical URL to sitemap.xml when the page should be indexed.
 */

export const campaign = {
  id: "burg-iroad-xmas-2026",

  // Preview banner, noindex, and the on-page checkout check while the
  // tracked URL is still empty. Keep this true until launch.
  stagingMode: true,

  partnership: {
    brand: "Youtopia Life",
    partner: "BURG Design",
    lockup: "Youtopia Life × BURG Design",
    signoff: "Stay curious.",
    disclosure:
      "Youtopia Life × BURG Design is a commercial partnership. Youtopia Life may receive a commercial benefit from qualifying purchases.",
  },

  editorial: {
    kicker: "A Christmas edit",
    titleLines: ["The Gift of", "Peace of Mind"],
    dek: "The IROAD X10-PRO, 128GB. A Christmas edit with BURG Design, for the drive home.",
  },

  product: {
    brand: "IROAD",
    name: "X10-PRO",
    storage: "128GB",
    fullName: "IROAD X10-PRO (128GB)",
    sourceName: "IROAD Australia",
    sourceUrl: "https://iroadau.com.au/",
    specs: [
      "4K Ultra HD front camera, Full HD rear camera",
      "Sony STARVIS 2 front sensor",
      "Night vision + HDR",
      "Parking recording modes",
      "Built-in GPS + Wi-Fi",
      "3-year warranty",
    ],
  },

  offer: {
    currency: "AUD",
    priceAud: 769,
    listedPriceAud: 999,
    listedPriceLabel: "BURG listed",
    savingPercent: 23,
    // Verified figures may show on this staging page. Public use of the
    // $999 comparison waits on permission.
    comparativePricingApproved: false,
    includesGst: null,
    includesShipping: null,
    stock: null,
    deliveryCutoff: null,
    installation: null,
    installationCost: null,
    ordersHandledBy: null,
    returnsHandledBy: null,
    warrantyHandledBy: null,
    startsOn: null,
    endsOn: null,
  },

  // null renders a labelled typographic slot. Drop in an authorised
  // root-relative path ("/campaigns/...") or an https URL.
  assets: {
    heroImage: null,
    heroImageAlt: "IROAD X10-PRO dash cam",
    heroPlaceholderLabel: "Authorised product photography — drop-in slot",
    partnerLogo: null,
    partnerLogoAlt: "BURG Design",
    partnerPlaceholderLabel: "Authorised BURG Design logo — drop-in slot",
  },

  // Tracked BURG checkout. Leave empty until Steve confirms the URL.
  checkoutUrl: "",

  promo: {
    // Placeholder so the copy control can be tested. Not a live code.
    code: "STAGING-TBC",
    confirmed: false,
    // Set to the query key BURG expects, for example "coupon".
    // null keeps the code copy-only and off the checkout URL.
    queryParam: null,
  },

  attribution: {
    // Incoming values win. Defaults fill only what the landing URL omits.
    passthrough: [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "utm_term",
      "ref",
      "fbclid",
    ],
    defaults: {
      utm_campaign: "burg-iroad-xmas-2026",
      ref: "youtopia",
    },
  },

  ctaLabel: "Continue to checkout",
  ctaLabelShort: "Continue",
  pendingLabel: "TBC prior to launch",
  stagingBanner: "Staging preview · Unconfirmed terms · Not indexed",
};
