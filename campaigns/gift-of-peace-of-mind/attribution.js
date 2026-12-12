/**
 * Pure attribution helpers for the BURG Christmas campaign.
 * Incoming landing-page parameters override defaults. Unsafe tokens
 * are dropped. Nothing here touches cookies or storage.
 */

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const TOKEN = /^[A-Za-z0-9_-]{1,120}$/;
const FBCLID = /^[A-Za-z0-9_-]{1,256}$/;

export function isSafeToken(key, value) {
  if (typeof value !== "string") return false;
  return (key === "fbclid" ? FBCLID : TOKEN).test(value);
}

export function readParams(search, keys) {
  const raw = String(search || "").replace(/^\?/, "");
  const params = new URLSearchParams(raw);
  const incoming = {};
  for (const key of keys || []) {
    const value = params.get(key);
    if (value && isSafeToken(key, value)) incoming[key] = value;
  }
  return incoming;
}

export function mergeAttribution(incoming, defaults) {
  const merged = {};
  const seen = new Set();
  const keys = [...Object.keys(defaults || {}), ...Object.keys(incoming || {})];
  for (const key of keys) {
    if (seen.has(key)) continue;
    seen.add(key);
    const fromIncoming = incoming && Object.prototype.hasOwnProperty.call(incoming, key)
      ? incoming[key]
      : "";
    const fromDefault = defaults && Object.prototype.hasOwnProperty.call(defaults, key)
      ? defaults[key]
      : "";
    const chosen = fromIncoming || fromDefault;
    if (typeof chosen === "string" && isSafeToken(key, chosen)) merged[key] = chosen;
  }
  return merged;
}

export function orderedAttribution(merged, keyOrder) {
  const ordered = {};
  for (const key of keyOrder || []) {
    if (merged && merged[key]) ordered[key] = merged[key];
  }
  for (const key of Object.keys(merged || {})) {
    if (!ordered[key] && merged[key]) ordered[key] = merged[key];
  }
  return ordered;
}

export function attributionQuery(attribution) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(attribution || {})) {
    if (isSafeToken(key, value)) params.append(key, value);
  }
  return params.toString();
}

function appendPromo(url, promo) {
  if (!promo || promo.confirmed !== true) return;
  const param = promo.queryParam;
  const code = promo.code;
  if (!isSafeToken("param", param) || !isSafeToken("code", code)) return;
  url.searchParams.set(param, code);
}

export function buildCheckoutUrl(checkoutUrl, attribution, promo) {
  const base = typeof checkoutUrl === "string" ? checkoutUrl.trim() : "";
  if (!base) return null;
  let url;
  try {
    url = new URL(base);
  } catch (_) {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  for (const [key, value] of Object.entries(attribution || {})) {
    if (isSafeToken(key, value)) url.searchParams.set(key, value);
  }
  appendPromo(url, promo);
  return url.toString();
}

export function checkoutState(checkoutUrl) {
  const base = typeof checkoutUrl === "string" ? checkoutUrl.trim() : "";
  if (!base) return "missing";
  return buildCheckoutUrl(base, {}, null) ? "ready" : "invalid";
}

export function assembleVisit(search, config) {
  const keys = config.attribution.passthrough;
  const incoming = readParams(search, keys);
  const attribution = orderedAttribution(
    mergeAttribution(incoming, config.attribution.defaults),
    keys,
  );
  return {
    incoming,
    attribution,
    query: attributionQuery(attribution),
    checkoutHref: buildCheckoutUrl(config.checkoutUrl, attribution, config.promo),
  };
}

/** Event properties for PostHog. fbclid is forwarded on the URL only. */
export function analyticsProperties(visit, config, extra) {
  const props = {
    campaign_id: config.id,
    staging: config.stagingMode === true,
    partner: "burg-design",
    product: "iroad-x10-pro-128gb",
    checkout_state: checkoutState(config.checkoutUrl),
    promo_confirmed: config.promo.confirmed === true,
    fbclid_present: Boolean(visit.attribution && visit.attribution.fbclid),
  };
  if (visit.attribution && visit.attribution.ref) props.ref = visit.attribution.ref;
  for (const key of UTM_KEYS) {
    if (visit.attribution && visit.attribution[key]) props[key] = visit.attribution[key];
  }
  if (extra) Object.assign(props, extra);
  delete props.fbclid;
  return props;
}
