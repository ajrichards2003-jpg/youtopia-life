import { campaign } from "./config.js";
import {
  analyticsProperties,
  assembleVisit,
  checkoutState,
} from "./attribution.js";

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const pageRoots = [];
let lastFocus = null;

function aud(amount) {
  return "$" + Number(amount).toLocaleString("en-AU");
}

function fillQuery(node, query) {
  node.replaceChildren();
  if (!query) return;
  query.split("&").forEach((part, index) => {
    if (index) node.append(document.createElement("wbr"), document.createTextNode("&"));
    else node.append(document.createTextNode("?"));
    node.append(document.createTextNode(part));
  });
}

function safeAsset(src) {
  if (typeof src !== "string" || !src.trim()) return "";
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  try {
    const url = new URL(src);
    if (url.protocol === "https:") return url.href;
  } catch (_) {}
  return "";
}

function capture(name, props) {
  try {
    const dnt = navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.msDoNotTrack === "1";
    if (dnt) return;
    if (typeof window.youtopiaBootPosthog === "function") window.youtopiaBootPosthog();
    const campaignLabels = window.youtopiaCampaign || {};
    const utm = {};
    for (const key of UTM_KEYS) {
      if (typeof campaignLabels[key] === "string") utm[key] = campaignLabels[key];
    }
    const body = Object.assign({}, utm, props);
    const opts = { transport: "sendBeacon" };
    if (window.posthog && typeof window.posthog.capture === "function") {
      window.posthog.capture(name, body, opts);
      return;
    }
    (window.__youtopiaEventQueue = window.__youtopiaEventQueue || []).push([name, body, opts]);
  } catch (_) {}
}

function publishCampaignLabels(visit) {
  const utm = {};
  for (const key of UTM_KEYS) {
    if (visit.attribution[key]) utm[key] = visit.attribution[key];
  }
  window.youtopiaCampaign = Object.assign({}, window.youtopiaCampaign || {}, utm);
}

function syncRobots() {
  let meta = document.querySelector('meta[name="robots"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "robots");
    document.head.append(meta);
  }
  meta.setAttribute("content", campaign.stagingMode ? "noindex, nofollow" : "index, follow");
}

function fillLines(node, lines) {
  node.replaceChildren();
  lines.forEach((line, index) => {
    if (index) node.append(document.createElement("br"));
    node.append(document.createTextNode(line));
  });
}

function gstNote(offer) {
  const gst = offer.includesGst;
  const shipping = offer.includesShipping;
  if (gst == null && shipping == null) {
    return "Whether this price includes GST and shipping is " + campaign.pendingLabel + ".";
  }
  const part = (flag, word) => {
    if (flag == null) return word + " " + campaign.pendingLabel;
    return flag ? word + " included" : word + " not included";
  };
  return part(gst, "GST") + ". " + part(shipping, "Shipping") + ".";
}

function flagLabel(value) {
  if (value == null) return null;
  return value ? "Included" : "Not included";
}

function addTerm(list, label, value) {
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  const pending = value == null || value === "";
  dd.textContent = pending ? campaign.pendingLabel : String(value);
  if (pending) dd.className = "is-pending";
  list.append(dt, dd);
}

function renderTerms() {
  const list = document.getElementById("term-list");
  const offer = campaign.offer;
  list.replaceChildren();
  if (offer.includesGst == null && offer.includesShipping == null) {
    addTerm(list, "GST and shipping", null);
  } else {
    addTerm(list, "GST", flagLabel(offer.includesGst));
    addTerm(list, "Shipping", flagLabel(offer.includesShipping));
  }
  addTerm(list, "Stock", offer.stock);
  addTerm(list, "Christmas delivery cut-off", offer.deliveryCutoff);
  if (offer.installation == null && offer.installationCost == null) {
    addTerm(list, "Installation and extra costs", null);
  } else {
    addTerm(list, "Installation", offer.installation);
    addTerm(list, "Extra installation cost", offer.installationCost);
  }
  addTerm(list, "Who handles orders", offer.ordersHandledBy);
  addTerm(list, "Who handles returns", offer.returnsHandledBy);
  addTerm(list, "Who handles the warranty", offer.warrantyHandledBy);
  if (offer.startsOn == null && offer.endsOn == null) {
    addTerm(list, "Offer dates", null);
  } else {
    addTerm(list, "Offer starts", offer.startsOn);
    addTerm(list, "Offer ends", offer.endsOn);
  }
  addTerm(
    list,
    "Permission to publish the listed price",
    offer.comparativePricingApproved ? "Approved" : null,
  );
  addTerm(list, "Tracked checkout URL", checkoutState(campaign.checkoutUrl) === "ready" ? "Confirmed" : null);
  addTerm(list, "Youtopia promo code", campaign.promo.confirmed === true ? "Confirmed" : null);
}

function renderSpecs() {
  const list = document.getElementById("spec-list");
  list.replaceChildren();
  campaign.product.specs.forEach((spec, index) => {
    const item = document.createElement("li");
    const num = document.createElement("span");
    num.textContent = String(index + 1).padStart(2, "0");
    const text = document.createElement("p");
    text.textContent = spec;
    item.append(num, text);
    list.append(item);
  });
}

function mountVisual(stage, src, alt, caption, placeholder) {
  const safe = safeAsset(src);
  if (!safe) {
    caption.textContent = placeholder;
    return;
  }
  const img = document.createElement("img");
  img.src = safe;
  img.alt = alt || "";
  img.decoding = "async";
  stage.replaceChildren(img);
  stage.classList.add("has-asset");
  caption.textContent = alt || "";
}

function renderOffer(visit) {
  const price = aud(campaign.offer.priceAud);
  document.getElementById("offer-price").textContent = price;
  document.getElementById("bar-price").textContent = price;
  const compare = document.getElementById("offer-compare");
  const showCompare = campaign.stagingMode || campaign.offer.comparativePricingApproved;
  if (showCompare) {
    compare.hidden = false;
    compare.textContent = campaign.offer.listedPriceLabel + " " + aud(campaign.offer.listedPriceAud)
      + " " + campaign.offer.currency + " · " + campaign.offer.savingPercent + "% saving";
  } else {
    compare.hidden = true;
    compare.textContent = "";
  }
  const permission = document.getElementById("offer-permission");
  if (showCompare && !campaign.offer.comparativePricingApproved) {
    permission.hidden = false;
    permission.textContent = "Comparative price shown for this staging review. Public permission is " + campaign.pendingLabel + ".";
  } else {
    permission.hidden = true;
    permission.textContent = "";
  }
  document.getElementById("offer-gst").textContent = gstNote(campaign.offer);
  const stagingNote = document.getElementById("cta-staging-note");
  if (campaign.stagingMode && checkoutState(campaign.checkoutUrl) !== "ready") {
    stagingNote.hidden = false;
    stagingNote.textContent = "Staging: this opens a pathway check. No order is placed.";
  } else {
    stagingNote.hidden = true;
    stagingNote.textContent = "";
  }
  const code = campaign.promo.code || "";
  document.getElementById("promo-code").textContent = code || campaign.pendingLabel;
  const promoNote = document.getElementById("promo-note");
  if (campaign.promo.confirmed === true) {
    promoNote.textContent = campaign.promo.queryParam
      ? "Confirmed. It will be sent as " + campaign.promo.queryParam + "."
      : "Confirmed. Copy it at checkout. It is not added to the URL.";
  } else {
    promoNote.textContent = "Staging placeholder. Not a live code. " + campaign.pendingLabel + ".";
  }
  fillQuery(document.getElementById("visit-query"), visit.query);
  document.getElementById("visit-note").textContent = "These parameters will be added to the BURG checkout URL. A channel value on the link you opened replaces the default.";
}

function renderSheet(visit) {
  document.getElementById("sheet-price").textContent = aud(campaign.offer.priceAud) + " " + campaign.offer.currency;
  const list = document.getElementById("sheet-params");
  list.replaceChildren();
  for (const [key, value] of Object.entries(visit.attribution)) {
    addTerm(list, key, value);
  }
  fillQuery(document.getElementById("sheet-query"), visit.query);
  const promo = document.getElementById("sheet-promo");
  const code = campaign.promo.code || "";
  if (!code) {
    promo.textContent = "Promo code: " + campaign.pendingLabel + ".";
  } else if (campaign.promo.confirmed !== true) {
    promo.textContent = "Promo code " + code + ". Staging placeholder, copy only. It is not added to the checkout URL. Live code " + campaign.pendingLabel + ".";
  } else if (!campaign.promo.queryParam) {
    promo.textContent = "Promo code " + code + ". Confirmed. Copy it at checkout. No URL parameter is configured.";
  } else {
    promo.textContent = "Promo code " + code + ". It will be sent as " + campaign.promo.queryParam + ".";
  }
  const urlLine = document.getElementById("sheet-url");
  if (visit.checkoutHref) {
    urlLine.textContent = visit.checkoutHref;
  } else if (checkoutState(campaign.checkoutUrl) === "invalid") {
    urlLine.textContent = "Checkout URL in the campaign config is not a valid https link. " + campaign.pendingLabel + ".";
  } else {
    urlLine.textContent = "Checkout URL: " + campaign.pendingLabel + ". Nothing has been sent.";
  }
}

function setInert(on) {
  for (const node of pageRoots) node.inert = on;
}

function openSheet(trigger) {
  const visit = assembleVisit(location.search, campaign);
  renderSheet(visit);
  const sheet = document.getElementById("checkout-check");
  lastFocus = trigger || document.activeElement;
  sheet.hidden = false;
  document.body.classList.add("sheet-open");
  setInert(true);
  sheet.querySelector(".sheet-panel").focus({ preventScroll: true });
}

function closeSheet() {
  const sheet = document.getElementById("checkout-check");
  sheet.hidden = true;
  document.body.classList.remove("sheet-open");
  setInert(false);
  if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
}

function onSheetKey(event) {
  const sheet = document.getElementById("checkout-check");
  if (sheet.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeSheet();
    return;
  }
  if (event.key !== "Tab") return;
  const panel = sheet.querySelector(".sheet-panel");
  const nodes = [...panel.querySelectorAll("button, a[href]")];
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function bindCheckout(anchor) {
  const apply = () => {
    const visit = assembleVisit(location.search, campaign);
    anchor.href = visit.checkoutHref || "#checkout-check";
    if (!visit.checkoutHref) {
      anchor.setAttribute("aria-haspopup", "dialog");
      anchor.setAttribute("aria-controls", "checkout-check");
      anchor.removeAttribute("rel");
    } else {
      anchor.removeAttribute("aria-haspopup");
      anchor.removeAttribute("aria-controls");
      anchor.setAttribute("rel", "sponsored noopener noreferrer");
    }
  };
  apply();
  anchor.addEventListener("click", (event) => {
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const visit = assembleVisit(location.search, campaign);
    publishCampaignLabels(visit);
    capture("campaign_checkout_intent", analyticsProperties(visit, campaign));
    if (!visit.checkoutHref) openSheet(anchor);
    else window.location.assign(visit.checkoutHref);
  });
}

function bindCopy() {
  const button = document.getElementById("copy-code");
  const status = document.getElementById("copy-status");
  const codeNode = document.getElementById("promo-code");
  let timer = 0;
  button.addEventListener("click", async () => {
    const code = campaign.promo.code || "";
    if (!code) return;
    let method = "clipboard";
    try {
      await navigator.clipboard.writeText(code);
    } catch (_) {
      method = "selection";
      const range = document.createRange();
      range.selectNodeContents(codeNode);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    const visit = assembleVisit(location.search, campaign);
    publishCampaignLabels(visit);
    capture("promo_code_copy", analyticsProperties(visit, campaign, { method }));
    button.textContent = "Copied";
    button.classList.add("is-copied");
    status.textContent = method === "clipboard" ? "Code copied." : "Code selected. Copy it from the selection.";
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.textContent = "Copy code";
      button.classList.remove("is-copied");
      status.textContent = "";
    }, 2400);
  });
}

function bindPurchaseBar() {
  const bar = document.getElementById("purchase-bar");
  const hero = document.getElementById("hero-checkout");
  const pathway = document.getElementById("purchase");
  const mobile = window.matchMedia("(max-width: 799px)");
  let heroGone = false;
  let pathwayVisible = false;
  const sync = () => {
    const visible = heroGone && !pathwayVisible && mobile.matches;
    bar.classList.toggle("is-visible", visible);
    document.body.classList.toggle("has-bar", visible);
  };
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      heroGone = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      sync();
    }, { threshold: 0 }).observe(hero);
    new IntersectionObserver(([entry]) => {
      pathwayVisible = entry.isIntersecting;
      sync();
    }, { threshold: 0.2 }).observe(pathway);
  }
  mobile.addEventListener("change", sync);
}

function init() {
  const visit = assembleVisit(location.search, campaign);
  publishCampaignLabels(visit);
  syncRobots();
  document.body.dataset.campaign = campaign.id;

  const banner = document.getElementById("preview-banner");
  if (!campaign.stagingMode) banner.remove();
  else banner.textContent = campaign.stagingBanner;

  fillLines(document.getElementById("title"), campaign.editorial.titleLines);
  document.getElementById("kicker").textContent = campaign.editorial.kicker;
  document.getElementById("partnership-line").textContent = campaign.partnership.lockup;
  document.getElementById("dek").textContent = campaign.editorial.dek;
  document.getElementById("disclosure").textContent = campaign.partnership.disclosure;
  document.getElementById("farewell").textContent = campaign.partnership.signoff;
  document.getElementById("frame-brand").textContent = campaign.product.brand;
  document.getElementById("frame-name").textContent = campaign.product.name;
  document.getElementById("frame-storage").textContent = campaign.product.storage;

  mountVisual(
    document.getElementById("hero-stage"),
    campaign.assets.heroImage,
    campaign.assets.heroImageAlt,
    document.getElementById("hero-caption"),
    campaign.assets.heroPlaceholderLabel,
  );
  mountVisual(
    document.getElementById("logo-stage"),
    campaign.assets.partnerLogo,
    campaign.assets.partnerLogoAlt,
    document.getElementById("logo-caption"),
    campaign.assets.partnerPlaceholderLabel,
  );

  renderSpecs();
  renderOffer(visit);
  renderTerms();

  for (const anchor of document.querySelectorAll("[data-cta='checkout']")) {
    const short = anchor.getAttribute("data-label-slot") === "short";
    anchor.textContent = short ? campaign.ctaLabelShort : campaign.ctaLabel;
    anchor.setAttribute("data-cta-label", anchor.textContent);
    bindCheckout(anchor);
  }
  bindCopy();
  bindPurchaseBar();

  for (const node of [
    document.querySelector(".skip"),
    banner,
    document.querySelector(".mast"),
    document.querySelector("main"),
    document.querySelector(".colophon"),
    document.getElementById("purchase-bar"),
  ]) {
    if (node && node.isConnected) pageRoots.push(node);
  }

  const sheet = document.getElementById("checkout-check");
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) closeSheet();
  });
  document.getElementById("sheet-close").addEventListener("click", closeSheet);
  document.addEventListener("keydown", onSheetKey);

  capture("campaign_page_view", analyticsProperties(visit, campaign));
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
