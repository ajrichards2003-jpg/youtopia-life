/**
 * Guards the staging BURG Christmas page: unconfirmed terms stay empty,
 * the page is noindex and off the sitemap, and checkout attribution is exact.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { campaign } from "../campaigns/gift-of-peace-of-mind/config.js";
import {
  analyticsProperties,
  assembleVisit,
  buildCheckoutUrl,
} from "../campaigns/gift-of-peace-of-mind/attribution.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    process.exit(1);
  }
}

const html = read("campaigns/gift-of-peace-of-mind/index.html");
const css = read("campaigns/gift-of-peace-of-mind/campaign.css");
const pageJs = read("campaigns/gift-of-peace-of-mind/campaign.js");
const sitemap = read("sitemap.xml");
const home = read("index.html");

for (const file of [
  "campaigns/gift-of-peace-of-mind/config.js",
  "campaigns/gift-of-peace-of-mind/attribution.js",
  "campaigns/gift-of-peace-of-mind/campaign.js",
]) {
  const checked = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  assert(checked.status === 0, checked.stderr || file);
}

assert(campaign.stagingMode === true, "stagingMode");
assert(campaign.checkoutUrl === "", "checkoutUrl must stay empty until confirmed");
assert(campaign.promo.confirmed === false && campaign.promo.queryParam === null, "promo");
assert(campaign.promo.code === "STAGING-TBC", "staging placeholder code");
assert(campaign.offer.priceAud === 769 && campaign.offer.listedPriceAud === 999, "prices");
assert(campaign.offer.savingPercent === Math.round((1 - 769 / 999) * 100), "saving math");
assert(campaign.offer.comparativePricingApproved === false, "comparative permission");
assert(campaign.assets.heroImage === null && campaign.assets.partnerLogo === null, "assets");
assert(campaign.pendingLabel === "TBC prior to launch", "pending label");
for (const key of [
  "includesGst", "includesShipping", "stock", "deliveryCutoff", "installation",
  "installationCost", "ordersHandledBy", "returnsHandledBy", "warrantyHandledBy",
  "startsOn", "endsOn",
]) {
  assert(campaign.offer[key] === null, key);
}
for (const spec of [
  "4K Ultra HD front camera, Full HD rear camera",
  "Sony STARVIS 2 front sensor",
  "Night vision + HDR",
  "Parking recording modes",
  "Built-in GPS + Wi-Fi",
  "3-year warranty",
]) {
  assert(campaign.product.specs.includes(spec), spec);
}

assert(html.includes('content="noindex, nofollow"'), "robots");
assert(html.includes(campaign.stagingBanner), "banner");
assert(html.includes(campaign.partnership.disclosure), "disclosure");
assert(html.includes('href="https://youtopialife.com/campaigns/gift-of-peace-of-mind/"'), "canonical");
assert(html.includes('href="https://iroadau.com.au/"'), "source");
assert(html.includes('id="copy-code"'), "copy control");
assert(html.includes("/assets/analytics-consent.js"), "consent");
assert(html.includes("/assets/analytics.js"), "analytics");
assert(html.includes("/assets/posthog-boot.js"), "posthog boot");
assert(html.includes('src="/campaigns/gift-of-peace-of-mind/campaign.js"'), "module");
assert(html.includes('href="/campaigns/gift-of-peace-of-mind/campaign.css"'), "css");
assert((html.match(/data-cta="checkout"/g) || []).length === 3, "checkout ctas");
assert(!sitemap.includes("gift-of-peace-of-mind") && !sitemap.includes("burg-iroad"), "sitemap");
assert(!home.includes("gift-of-peace-of-mind"), "homepage untouched by a campaign link");
assert(!/innerHTML|localStorage|sessionStorage|document\.cookie/.test(pageJs), "cookieless page script");
assert(pageJs.includes("campaign_page_view"), "page view event");
assert(pageJs.includes("campaign_checkout_intent"), "checkout event");
assert(pageJs.includes("promo_code_copy"), "copy event");
assert(!/adam|founder-adam/i.test(html + css + pageJs), "no founder imagery or name on the page");

const allowedHosts = new Set([
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "iroadau.com.au",
  "www.iroadau.com.au",
  "youtopialife.com",
]);
for (const file of [html, css, pageJs, read("campaigns/gift-of-peace-of-mind/config.js"), read("campaigns/gift-of-peace-of-mind/attribution.js")]) {
  for (const match of file.match(/https?:\/\/[^\s"'<>)]+/g) || []) {
    const host = new URL(match).hostname;
    assert(allowedHosts.has(host), "unexpected URL " + match);
  }
}
for (const name of readdirSync(new URL("campaigns/gift-of-peace-of-mind/", root))) {
  assert(!/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(name), "no product art checked in: " + name);
}

const visit = assembleVisit(
  "?utm_source=facebook&utm_medium=story&utm_content=peace-of-mind&utm_term=gift&fbclid=IwAR0staging_Test",
  campaign,
);
assert(visit.checkoutHref === null, "no live checkout");
assert(visit.attribution.utm_source === "facebook", "source");
assert(visit.attribution.utm_medium === "story", "medium");
assert(visit.attribution.utm_campaign === "burg-iroad-xmas-2026", "default campaign");
assert(visit.attribution.utm_content === "peace-of-mind", "content");
assert(visit.attribution.utm_term === "gift", "term");
assert(visit.attribution.ref === "youtopia", "default ref");
assert(visit.attribution.fbclid === "IwAR0staging_Test", "fbclid");
assert(
  visit.query === "utm_source=facebook&utm_medium=story&utm_campaign=burg-iroad-xmas-2026&utm_content=peace-of-mind&utm_term=gift&ref=youtopia&fbclid=IwAR0staging_Test",
  visit.query,
);

const override = assembleVisit("?utm_campaign=personal-fb&ref=facebook-bio", campaign);
assert(override.attribution.utm_campaign === "personal-fb" && override.attribution.ref === "facebook-bio", "incoming wins");
assert(!override.attribution.utm_source, "no invented source");

const dirty = assembleVisit("?utm_source=face%20book&utm_medium=javascript:alert(1)&fbclid=ok&ref=", campaign);
assert(!dirty.attribution.utm_source && !dirty.attribution.utm_medium, "unsafe tokens dropped");
assert(dirty.attribution.fbclid === "ok" && dirty.attribution.ref === "youtopia", "defaults remain");

assert(!assembleVisit("?fbclid=" + "a".repeat(257), campaign).attribution.fbclid, "fbclid length");
assert(assembleVisit("?fbclid=" + "b".repeat(256), campaign).attribution.fbclid.length === 256, "fbclid max");

const bare = assembleVisit("", campaign);
assert(bare.query === "utm_campaign=burg-iroad-xmas-2026&ref=youtopia", bare.query);

const props = analyticsProperties(visit, campaign);
assert(props.fbclid_present === true && !Object.hasOwn(props, "fbclid"), "fbclid not in analytics");
assert(props.utm_source === "facebook" && props.ref === "youtopia", "analytics labels");
assert(props.checkout_state === "missing" && props.promo_confirmed === false && props.staging === true, "analytics state");
assert(props.campaign_id === "burg-iroad-xmas-2026", "campaign id");

assert(buildCheckoutUrl("http://checkout.example/bag", visit.attribution, campaign.promo) === null, "https only");
assert(buildCheckoutUrl("javascript:alert(1)", {}, null) === null, "no javascript url");
assert(buildCheckoutUrl("https://user:pass@checkout.example/bag", {}, null) === null, "no credentials");
assert(buildCheckoutUrl("", visit.attribution, campaign.promo) === null, "empty url");

const ready = buildCheckoutUrl(
  "https://checkout.example.com/bag?sku=x10&utm_campaign=keep-me",
  visit.attribution,
  campaign.promo,
);
assert(ready && !ready.includes("STAGING-TBC"), "placeholder code stays off the url");
const readyUrl = new URL(ready);
assert(readyUrl.searchParams.get("sku") === "x10", "merchant params kept");
assert(readyUrl.searchParams.get("utm_campaign") === "burg-iroad-xmas-2026", "landing attribution wins");
assert(readyUrl.searchParams.get("fbclid") === "IwAR0staging_Test", "fbclid forwarded");

const coded = buildCheckoutUrl("https://checkout.example.com/bag", { ref: "youtopia" }, {
  code: "YOUTOPIA1",
  confirmed: true,
  queryParam: "coupon",
});
assert(new URL(coded).searchParams.get("coupon") === "YOUTOPIA1", "confirmed promo param");
const copyOnly = buildCheckoutUrl("https://checkout.example.com/bag", { ref: "youtopia" }, {
  code: "YOUTOPIA1",
  confirmed: true,
  queryParam: null,
});
assert(!copyOnly.includes("YOUTOPIA1"), "copy-only promo");

console.log("PASS: BURG Christmas staging campaign, noindex, and attribution passthrough");
