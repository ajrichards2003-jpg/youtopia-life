// Install before the homepage carousel initialises. Return to the editorial lead on 25 December AEDT.
(() => {
 const host = document.querySelector('.ultra-intro');
 if (!host || Date.now() >= Date.parse('2026-12-25T00:00:00+11:00')) return;
 host.insertAdjacentHTML('afterend', `<aside aria-label="IROAD partner offer" style="background:#12352d;color:white;text-align:center;padding:17px 14px;line-height:1.7;font-size:16px">
 <strong>Protect what matters.</strong> &nbsp; Ad · IROAD X10-PRO 128 GB · $749 plus freight. Fitting extra. Use <b>YOUTOPIA</b> by 11.59 pm AEDT on 24 Dec 2026, while stocks last. &nbsp;
 <a data-cta="order" data-cta-label="iroad_banner" style="color:#9bf4d4;text-decoration:underline;font-weight:700" href="/drive/?utm_source=youtopia&amp;utm_medium=website&amp;utm_campaign=iroad_x10&amp;utm_content=banner">Shop the offer →</a></aside>`);
 const refresh = () => { if(Date.now() >= Date.parse('2026-12-25T00:00:00+11:00')) location.reload() };
 window.addEventListener('pageshow',refresh);
 setTimeout(refresh,Math.max(1,Date.parse('2026-12-25T00:00:00+11:00')-Date.now()+100));
 const first = host.querySelector('.intro-slide'), dot = host.querySelector('.intro-dot');
 if (!first || !dot || host.querySelector('.burg-feature')) return;
 first.insertAdjacentHTML('beforebegin', `<article class="intro-slide burg-feature" aria-hidden="true">
 <div class="burg-art" aria-hidden="true"></div>
 <div class="burg-text"><small>AD · YOUTOPIA LIFE × BURG DESIGN</small>
 <h2>Stay safe this<br><em>festive season.</em></h2>
 <p>IROAD X10-PRO · 128 GB<br>4K front · Full HD rear</p>
 <a href="/drive/?utm_source=youtopia&utm_medium=website&utm_campaign=iroad_x10&utm_content=carousel" data-cta="order" data-cta-label="iroad_carousel">Buy from BURG · $749</a>
 <div>Code YOUTOPIA · Ends 24 Dec, 11.59 pm AEDT.<br>Freight and fitting extra.</div></div></article>`);
 dot.insertAdjacentHTML('beforebegin','<button type="button" class="intro-dot" aria-label="IROAD dash cam offer" aria-pressed="false"></button>');
})();
