/* STELLARS — add decorative plushie stickers to visual containers only. */
(() => {
  "use strict";
  const root = "";
  const plans = [
    [".birthday-home-section", [["plush-bunny.svg","top-right",106],["plush-bear.svg","bottom-right",94],["plush-kitten.svg","top-left",72]]],
    [".birthday-home-section .birthday-preview-card", [["plush-kitten.svg","card-right",74]]],
    [".home-quick-access", [["plush-bear.svg","top-right",78]]],
    [".home-identities", [["plush-bunny.svg","top-left",74]]],
    [".home-history-section", [["plush-kitten.svg","top-right",78]]],
    [".home-outer-space", [["plush-bear.svg","bottom-right",76]]],
    [".pulse-home-shell", [["plush-bunny.svg","top-right",82],["plush-kitten.svg","bottom-left",66]]],
    [".about-shell", [["plush-bear.svg","bottom-right",82]]],
    [".birthday-hero", [["plush-bunny.svg","top-right",92]]],
    [".birthday-directory-section", [["plush-kitten.svg","top-right",78]]],
    [".radio-hero", [["plush-kitten.svg","top-right",94],["plush-bunny.svg","bottom-right",72]]],
    [".radio-countdown-card", [["plush-bear.svg","top-right",68]]],
    [".letters-hero", [["plush-bunny.svg","top-right",88]]],
    [".letters-compose-section", [["plush-kitten.svg","top-right",76]]],
    [".letters-wall-section", [["plush-bear.svg","bottom-right",82]]],
    [".study-hero", [["plush-bear.svg","top-right",92]]],
    [".study-panel", [["plush-bunny.svg","top-right",78]]],
    [".suggestion-hero", [["plush-kitten.svg","top-right",92]]],
    [".suggestion-panel", [["plush-bunny.svg","top-right",76]]],
    [".library-hero", [["plush-bunny.svg","top-right",90]]],
    [".library-section", [["plush-kitten.svg","top-right",80]]],
    [".lecturers-hero", [["plush-bear.svg","top-right",90]]],
    [".lecturer-directory", [["plush-kitten.svg","top-right",78]]],
    [".crew-role-section", [["plush-bunny.svg","top-right",80]]],
    [".academic-login-card", [["plush-kitten.svg","top-right",70]]],
    [".academic-access-card", [["plush-bear.svg","top-right",70]]],
    [".world-app .panel", [["plush-bunny.svg","top-right",68]]]
  ];
  const makeSticker = (file, place, size, index) => {
    const img = document.createElement("img");
    img.className = "st-pink-sticker " + place + (index % 2 ? " delay" : "");
    img.src = root + "assets/stickers/" + file;
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.loading = "eager";
    img.decoding = "async";
    img.style.setProperty("--sticker-size", size + "px");
    img.addEventListener("error", () => img.remove(), { once: true });
    return img;
  };
  const attach = (el, list) => {
    if (!el || el.dataset.stPinkDecorated === "1") return;
    el.dataset.stPinkDecorated = "1";
    el.classList.add("st-pink-decorated");
    list.forEach((item, i) => el.appendChild(makeSticker(item[0], item[1], item[2], i)));
  };
  const run = () => {
    plans.forEach(([selector, stickers]) => {
      document.querySelectorAll(selector).forEach((el) => attach(el, stickers));
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
  else run();
})();
