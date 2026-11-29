/* Deferred homepage behaviour: campaign fields on the Evidence Brief form,
   and the BiVACOR film, loaded only after a click. */
(() => {
  "use strict";

  const form = document.querySelector('form[name="youtopia-weekly"]');
  if (form) {
    const params = new URLSearchParams(location.search);
    for (const name of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
      const field = form.elements.namedItem(name);
      if (field && "value" in field) field.value = (params.get(name) || "").slice(0, 120);
    }
  }

  const menu = document.querySelector(".home-menu");
  if (menu) {
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => { menu.open = false; });
    });
  }

  const open = document.querySelector("[data-intro-video]");
  const overlay = document.querySelector(".film-overlay");
  const frame = overlay ? overlay.querySelector("iframe") : null;
  const close = document.querySelector("[data-intro-video-close]");
  if (!open || !overlay || !frame || !close) return;

  function shut() {
    overlay.hidden = true;
    frame.src = "";
    document.body.style.overflow = "";
    open.focus();
  }

  open.addEventListener("click", () => {
    const id = open.getAttribute("data-intro-video");
    if (!id) return;
    const origin = encodeURIComponent(location.origin);
    frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) +
      "?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=" + origin;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    close.focus();
  });

  close.addEventListener("click", shut);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) shut();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) shut();
  });
})();
