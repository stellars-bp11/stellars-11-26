/* Plush decorations are intentionally limited to the Home Upcoming Birthday box. */
(() => {
  "use strict";
  const stickers = [
    ["plush-bunny.svg","top-right",104],
    ["plush-bear.svg","bottom-right",92],
    ["plush-kitten.svg","top-left",72]
  ];
  const create = ([file,place,size], index) => {
    const img = document.createElement("img");
    img.className = "st-pink-sticker " + place + (index % 2 ? " delay" : "");
    img.src = "assets/stickers/" + file;
    img.alt = "";
    img.setAttribute("aria-hidden","true");
    img.loading = "eager";
    img.decoding = "async";
    img.style.setProperty("--sticker-size", size + "px");
    img.addEventListener("error", () => img.remove(), { once:true });
    return img;
  };
  const run = () => {
    const section = document.querySelector(".birthday-home-section");
    if (!section || section.dataset.plushDecorated === "1") return;
    section.dataset.plushDecorated = "1";
    section.classList.add("st-pink-decorated");
    stickers.forEach((item,index) => section.appendChild(create(item,index)));
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded",run,{once:true});
  } else {
    run();
  }
})();

/* Load Christmas decorations on pages already sharing the global Home embellishment script. */
(() => { if (document.querySelector('script[src*="christmas-decorations.js"]')) return; const s=document.createElement("script"); s.src="christmas-decorations.js?v=20261211-smooth-v3"; document.head.appendChild(s); })();
