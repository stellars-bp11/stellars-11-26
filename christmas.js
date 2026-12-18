/* STELLARS — Christmas Under the Stars.
   Decorative-only layer: no Firebase, Cloudinary, auth, game, or countdown logic. */
(() => {
  "use strict";
  const root = document.documentElement;
  const body = document.body;
  if (!body || body.dataset.xmasLayerReady === "cartoon-v2") return;
  body.dataset.xmasLayerReady = "cartoon-v2";

  const KEY = "stellars-christmas-theme-v2";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const page = body.dataset.christmasPage || "general";
  const oldThemeSheets = Array.from(document.querySelectorAll('link[rel="stylesheet"][href*="christmas-theme.css"]'));
  let enabled = true;
  try { enabled = localStorage.getItem(KEY) !== "off"; } catch (_) {}

  const snowLayers = [];
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "xmas-theme-toggle";
  toggle.textContent = "🎄 Tema Natal: ON";
  toggle.setAttribute("aria-label", "Aktifkan atau matikan tema Natal");
  toggle.setAttribute("aria-pressed", "true");
  body.appendChild(toggle);

  const setEnabled = (value) => {
    enabled = Boolean(value);
    root.classList.toggle("xmas-theme-off", !enabled);
    oldThemeSheets.forEach((sheet) => { sheet.disabled = !enabled; });
    toggle.textContent = enabled ? "🎄 Tema Natal: ON" : "🎄 Tema Natal: OFF";
    toggle.setAttribute("aria-pressed", String(enabled));
    snowLayers.forEach((layer) => { layer.hidden = !enabled; });
    try { localStorage.setItem(KEY, enabled ? "on" : "off"); } catch (_) {}
  };
  toggle.addEventListener("click", () => setEnabled(!enabled));

  const makeSnowLayer = (modifier, amount) => {
    const layer = document.createElement("div");
    layer.className = "xmas-snow-layer " + modifier;
    layer.setAttribute("aria-hidden", "true");
    const glyphs = ["❄", "❅", "✦"];
    for (let i = 0; i < amount; i += 1) {
      const flake = document.createElement("span");
      flake.className = "xmas-flake";
      flake.textContent = glyphs[i % glyphs.length];
      flake.style.setProperty("--x", (Math.random() * 100) + "vw");
      flake.style.setProperty("--size", (7 + Math.random() * 12) + "px");
      flake.style.setProperty("--alpha", (0.3 + Math.random() * 0.55).toFixed(2));
      flake.style.setProperty("--duration", (10 + Math.random() * 15) + "s");
      flake.style.setProperty("--delay", (-Math.random() * 22) + "s");
      flake.style.setProperty("--drift", (-38 + Math.random() * 76) + "px");
      layer.appendChild(flake);
    }
    body.appendChild(layer);
    snowLayers.push(layer);
  };

  if (!reducedMotion) {
    const baseCount = mobile ? 10 : 22;
    makeSnowLayer("xmas-snow-layer--back", Math.max(5, Math.round(baseCount * 0.55)));
    makeSnowLayer("xmas-snow-layer--middle", baseCount);
    makeSnowLayer("xmas-snow-layer--front", mobile ? 7 : 14);
  }

  document.addEventListener("visibilitychange", () => {
    body.classList.toggle("xmas-paused", document.hidden);
  });

  // Header lights and Santa hat. Existing logo dimensions are untouched.
  const header = document.querySelector(".site-header, .academic-header, .world-header, header");
  if (header && !header.querySelector(".xmas-fairy-wire")) {
    const wire = document.createElement("div");
    wire.className = "xmas-fairy-wire";
    wire.setAttribute("aria-hidden", "true");
    const colors = ["var(--xmas-red)", "var(--xmas-gold)", "var(--xmas-green)", "var(--xmas-ice)"];
    for (let i = 0; i < 17; i += 1) {
      const bulb = document.createElement("i");
      bulb.style.setProperty("--bulb", colors[i % colors.length]);
      bulb.style.animationDelay = (-Math.random() * 1.8) + "s";
      wire.appendChild(bulb);
    }
    header.appendChild(wire);
  }
  const logo = document.querySelector(".site-header .logo, .academic-header .logo, .world-header .logo, a.logo, .logo");
  if (logo && !logo.querySelector(".xmas-santa-hat")) {
    const computed = window.getComputedStyle(logo);
    if (computed.position === "static") logo.style.position = "relative";
    const hat = document.createElement("span");
    hat.className = "xmas-santa-hat";
    hat.setAttribute("aria-hidden", "true");
    logo.appendChild(hat);
  }

  // A different local SVG mascot gives each page its own tiny holiday identity.
  const mascotByPage = {
    home: "santa.svg",
    lecturers: "reindeer.svg",
    crewmates: "gingerbread.svg",
    "crewmates-archive": "gingerbread.svg",
    library: "stocking.svg",
    academic: "bell.svg",
    radio: "candy-cane.svg",
    birthday: "snowman.svg",
    world: "tree.svg",
    study: "holly.svg",
    suggestion: "gift.svg",
    tapin: "santa.svg",
    letters: "gift.svg",
    hub: "reindeer.svg",
    admin: "bell.svg",
    eilien: "star.svg"
  };
  const mascot = mascotByPage[page] || "star.svg";
  const mascotHostSelectors = {
    home: ".home-hero",
    lecturers: ".lecturers-hero",
    crewmates: ".crew-coming-soon,.site-header",
    "crewmates-archive": ".site-header",
    library: ".library-hero,.library-access-card",
    academic: ".academic-header,.academic-access-card",
    radio: ".radio-hero",
    birthday: ".birthday-hero",
    world: ".world-intro,.world-header",
    study: ".study-hero",
    suggestion: ".suggestion-hero",
    tapin: ".tapin-hero",
    letters: ".letters-hero",
    hub: "main,header",
    admin: "main",
    eilien: "#memoryBookSpread,#pageTitle"
  };
  const host = document.querySelector(mascotHostSelectors[page] || "main,header");
  if (host && !host.querySelector(":scope > .xmas-mascot")) {
    host.classList.add("xmas-mascot-host");
    const img = document.createElement("img");
    img.className = "xmas-mascot";
    img.src = "assets/christmas/" + mascot;
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.decoding = "async";
    img.addEventListener("error", () => img.remove(), { once: true });
    host.appendChild(img);
  }

  // Video overlay is an absolute layer; the video element and playback are untouched.
  document.querySelectorAll("video.background-video, .home-hero video, .hero video").forEach((video) => {
    const parent = video.parentElement;
    if (!parent || parent.querySelector(":scope > .xmas-video-overlay")) return;
    if (window.getComputedStyle(parent).position === "static") parent.style.position = "relative";
    const overlay = document.createElement("span");
    overlay.className = "xmas-video-overlay";
    overlay.setAttribute("aria-hidden", "true");
    parent.appendChild(overlay);
  });

  // Small sticker frames and gentle reveal/tilt on existing cards only.
  const cardSelector = [
    ".quick-access-card", ".pulse-home-shell", ".lecturer-card", ".crew-card", ".crewmate-card",
    ".library-access-card", ".memory-card", ".academic-access-card", ".academic-grade-card",
    ".academic-result-card", ".admin-results-stat", ".radio-share-card", ".radio-prompt-card",
    ".birthday-preview-card", ".birthday-person-card", ".study-panel", ".study-folder-card",
    ".suggestion-panel", ".suggestion-card", ".tapin-reminder-card", ".tapin-message",
    ".world-access-gate", ".world-chat-panel", ".panel", ".letters-compose-section",
    ".letters-card", ".private-mail-card", ".crew-coming-soon-card"
  ].join(",");
  let cardSequence = 0;
  const decorateCard = (card) => {
    if (card.classList.contains("xmas-themed-card")) return;
    const index = cardSequence++;
    card.classList.add("xmas-themed-card", "xmas-reveal");
    if (!reducedMotion && !mobile) {
      card.classList.add("xmas-hover-card");
      card.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--tilt-x", (x * 3.2).toFixed(2) + "deg");
        card.style.setProperty("--tilt-y", (-y * 3.2).toFixed(2) + "deg");
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
      }, { passive: true });
    }
    card.style.setProperty("--xmas-stagger", Math.min(index % 6, 5) * 65 + "ms");
    if (revealObserver) revealObserver.observe(card);
    else card.classList.add("xmas-in");
  };
  let revealObserver = null;
  if (!reducedMotion && "IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("xmas-in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -35px 0px" });
  }
  const decorateCards = () => {
    document.querySelectorAll(cardSelector).forEach(decorateCard);
  };
  decorateCards();

  // Birthday, Library and Radio cards can arrive after Firebase/Cloudinary data loads.
  // Observe only new children; app logic and data requests are not modified.
  if ("MutationObserver" in window) {
    const cardObserver = new MutationObserver(() => decorateCards());
    cardObserver.observe(body, { childList: true, subtree: true });
  }

  // Footer snow bump and waving reindeer; no extra layout height.
  const footer = document.querySelector("footer");
  if (footer && !footer.querySelector(".xmas-footer-mascot")) {
    const footerMascot = document.createElement("img");
    footerMascot.className = "xmas-footer-mascot";
    footerMascot.src = "assets/christmas/reindeer.svg";
    footerMascot.alt = "";
    footerMascot.setAttribute("aria-hidden", "true");
    footerMascot.addEventListener("error", () => footerMascot.remove(), { once: true });
    footer.appendChild(footerMascot);
  }

  const confettiSymbols = ["✦", "★", "❄", "✧", "🎁"];
  const burst = (x, y, amount = 9) => {
    if (!enabled || reducedMotion || document.hidden) return;
    for (let i = 0; i < amount; i += 1) {
      const piece = document.createElement("span");
      piece.className = "xmas-confetti";
      piece.textContent = confettiSymbols[i % confettiSymbols.length];
      piece.style.left = x + "px";
      piece.style.top = y + "px";
      piece.style.setProperty("--dx", (Math.random() * 150 - 75) + "px");
      piece.style.setProperty("--dy", (Math.random() * -130 - 18) + "px");
      body.appendChild(piece);
      piece.addEventListener("animationend", () => piece.remove(), { once: true });
    }
  };

  // Easter egg: five logo clicks launch Santa's sleigh.
  let logoClicks = 0;
  let logoClickTimer = 0;
  if (logo) {
    logo.addEventListener("click", () => {
      if (!enabled) return;
      logoClicks += 1;
      window.clearTimeout(logoClickTimer);
      logoClickTimer = window.setTimeout(() => { logoClicks = 0; }, 1900);
      if (logoClicks >= 5) {
        logoClicks = 0;
        const sleigh = document.createElement("span");
        sleigh.className = "xmas-rocket-trail";
        sleigh.textContent = "🎅🛷🦌";
        body.appendChild(sleigh);
        sleigh.addEventListener("animationend", () => sleigh.remove(), { once: true });
        burst(window.innerWidth * 0.45, window.innerHeight * 0.22, 20);
      }
    });
  }

  // Click the tree-top area for a five-second snowfall burst.
  const treeArt = document.querySelector(".christmas-tree-art");
  if (treeArt) {
    treeArt.addEventListener("click", (event) => {
      if (!enabled || reducedMotion) return;
      const rect = treeArt.getBoundingClientRect();
      const relativeY = (event.clientY - rect.top) / Math.max(rect.height, 1);
      if (relativeY > 0.32) return;
      const snow = snowLayers[1];
      const temporaryFlakes = [];
      if (snow) {
        for (let i = 0; i < (mobile ? 12 : 28); i += 1) {
          const flake = document.createElement("span");
          flake.className = "xmas-flake";
          flake.textContent = i % 2 ? "❄" : "✦";
          flake.style.setProperty("--x", (Math.random() * 100) + "vw");
          flake.style.setProperty("--size", (10 + Math.random() * 12) + "px");
          flake.style.setProperty("--alpha", "0.9");
          flake.style.setProperty("--duration", (3 + Math.random() * 3) + "s");
          flake.style.setProperty("--delay", "0s");
          flake.style.setProperty("--drift", (-55 + Math.random() * 110) + "px");
          snow.appendChild(flake);
          temporaryFlakes.push(flake);
        }
      }
      burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.2, 22);
      window.setTimeout(() => temporaryFlakes.forEach((flake) => flake.remove()), 5000);
    });
  }

  // Existing Party Mode button gains a temporary Christmas burst.
  const partyButton = document.querySelector(".party-toggle");
  if (partyButton) {
    let partyTimer = 0;
    partyButton.addEventListener("click", () => {
      if (!enabled || reducedMotion) return;
      root.classList.add("xmas-party");
      burst(window.innerWidth * 0.5, window.innerHeight * 0.35, 24);
      window.clearTimeout(partyTimer);
      partyTimer = window.setTimeout(() => root.classList.remove("xmas-party"), 6000);
    });
  }

  document.addEventListener("click", (event) => {
    if (!enabled || reducedMotion) return;
    const target = event.target.closest("button,a,[role='button']");
    if (!target || target === toggle || target.disabled) return;
    burst(event.clientX, event.clientY, 6);
  });

  // Desktop-only cursor stardust, throttled to keep phones cool.
  if (!reducedMotion && !mobile) {
    let lastSpark = 0;
    document.addEventListener("pointermove", (event) => {
      if (!enabled || document.hidden || performance.now() - lastSpark < 115) return;
      lastSpark = performance.now();
      const spark = document.createElement("span");
      spark.className = "xmas-cursor-spark";
      spark.textContent = Math.random() > 0.5 ? "✦" : "❄";
      spark.style.left = event.clientX + "px";
      spark.style.top = event.clientY + "px";
      body.appendChild(spark);
      spark.addEventListener("animationend", () => spark.remove(), { once: true });
    }, { passive: true });
  }

  setEnabled(enabled);
})();