/* =========================================================
   STELLARS — CHRISTMAS UNDER THE STARS
   Global, vanilla-JS decorative layer. Existing Firebase,
   Cloudinary, account, game and gift logic is left untouched.
========================================================= */
(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  if (!body || body.dataset.xmasGlobalReady === "v1") return;
  body.dataset.xmasGlobalReady = "v1";

  const STORAGE_KEY = "stellars-christmas-theme-v1";
  const SOUND_KEY = "stellars-christmas-sound-v1";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const page = body.dataset.christmasPage || (
    body.classList.contains("crewmates-page") ? "crewmates" : "other"
  );

  const safeRead = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_) { return fallback; }
  };
  const safeWrite = (key, value) => {
    try { localStorage.setItem(key, value); } catch (_) { /* Private browsing can disable storage. */ }
  };

  let themeOn = safeRead(STORAGE_KEY, "on") !== "off";
  let soundOn = safeRead(SOUND_KEY, "off") === "on";
  let stormUntil = 0;
  let audioContext = null;
  let rafId = 0;
  let lastFrame = 0;
  let flakes = [];
  let stars = [];
  let shootingStar = null;
  let lastMeteorAt = 0;

  const legacyThemeLinks = () => [...document.querySelectorAll('link[rel="stylesheet"][href*="christmas-theme.css"]')];
  const setLegacyTheme = enabled => {
    legacyThemeLinks().forEach(link => { link.disabled = !enabled; });
  };

  // Background sky and canvas are fixed overlays and never participate in page layout.
  const sky = document.createElement("div");
  sky.className = "xmas-global-sky";
  sky.setAttribute("aria-hidden", "true");
  body.prepend(sky);

  // Optional tint above existing full-bleed video backgrounds; it never changes the video's box.
  if (document.querySelector(".background-video, .home-hero video, .profile-hero video")) {
    const videoWash = document.createElement("div");
    videoWash.className = "xmas-video-wash";
    videoWash.setAttribute("aria-hidden", "true");
    body.append(videoWash);
  }

  const snowCanvas = document.createElement("canvas");
  snowCanvas.className = "xmas-snow-canvas";
  snowCanvas.setAttribute("aria-hidden", "true");
  snowCanvas.dataset.pixelMode = page === "world" ? "true" : "false";
  body.append(snowCanvas);
  const ctx = snowCanvas.getContext("2d", { alpha: true });

  const controls = document.createElement("div");
  controls.className = "xmas-global-controls";
  controls.setAttribute("aria-label", "Christmas theme controls");

  const themeButton = document.createElement("button");
  themeButton.className = "xmas-global-control";
  themeButton.type = "button";
  themeButton.setAttribute("aria-pressed", String(themeOn));
  themeButton.setAttribute("aria-label", "Toggle Christmas theme");
  themeButton.textContent = themeOn ? "🎄 Tema Natal: ON" : "🎄 Tema Natal: OFF";

  const soundButton = document.createElement("button");
  soundButton.className = "xmas-global-control";
  soundButton.type = "button";
  soundButton.setAttribute("aria-pressed", String(soundOn));
  soundButton.setAttribute("aria-label", "Toggle optional Christmas bell sounds");
  soundButton.textContent = soundOn ? "🔔 Sound: ON" : "🔕 Sound: OFF";
  controls.append(themeButton, soundButton);
  body.append(controls);

  function applyTheme(enabled) {
    themeOn = Boolean(enabled);
    root.classList.toggle("xmas-theme-on", themeOn);
    root.classList.toggle("xmas-theme-off", !themeOn);
    setLegacyTheme(themeOn);
    themeButton.textContent = themeOn ? "🎄 Tema Natal: ON" : "🎄 Tema Natal: OFF";
    themeButton.setAttribute("aria-pressed", String(themeOn));
    safeWrite(STORAGE_KEY, themeOn ? "on" : "off");
    if (themeOn && !reducedMotion && !document.hidden) startSnow();
    else stopSnow();
  }

  // Optional bell sound: default OFF. Audio is created only after an explicit user action.
  function playBell() {
    if (!soundOn || !themeOn || reducedMotion) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      audioContext = audioContext || new AudioCtx();
      if (audioContext.state === "suspended") audioContext.resume();
      const now = audioContext.currentTime;
      [880, 1174.66].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, now + index * .055);
        gain.gain.setValueAtTime(.0001, now + index * .055);
        gain.gain.exponentialRampToValueAtTime(.045, now + index * .055 + .018);
        gain.gain.exponentialRampToValueAtTime(.0001, now + index * .055 + .32);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(now + index * .055);
        oscillator.stop(now + index * .055 + .34);
      });
    } catch (_) { /* Audio is optional and must never affect site functionality. */ }
  }

  themeButton.addEventListener("click", () => {
    applyTheme(!themeOn);
    if (themeOn) playBell();
  });
  soundButton.addEventListener("click", () => {
    soundOn = !soundOn;
    safeWrite(SOUND_KEY, soundOn ? "on" : "off");
    soundButton.textContent = soundOn ? "🔔 Sound: ON" : "🔕 Sound: OFF";
    soundButton.setAttribute("aria-pressed", String(soundOn));
    if (soundOn) playBell();
  });

  // Reuse an existing seasonal snow control if it exists; its body class pauses this canvas too.
  const oldSnowButton = document.querySelector(".st-xmas-snow-toggle");
  if (oldSnowButton && body.classList.contains("st-snow-paused")) {
    snowCanvas.hidden = true;
  }

  // Add a string of warm lights without changing the header's height or flow.
  function addLights(header) {
    if (!header || header.querySelector(".xmas-light-string,.st-christmas-lights")) return;
    const lights = document.createElement("div");
    lights.className = "xmas-light-string";
    lights.setAttribute("aria-hidden", "true");
    const palette = ["#b92f43", "#e9c46c", "#2d8b5a", "#fff3d8"];
    for (let i = 0; i < 15; i += 1) {
      const bulb = document.createElement("span");
      bulb.className = "xmas-light-bulb";
      bulb.style.left = (2 + i * 6.85) + "%";
      bulb.style.setProperty("--bulb-color", palette[i % palette.length]);
      bulb.style.setProperty("--bulb-delay", (-(i % 6) * .31) + "s");
      lights.append(bulb);
    }
    const computed = window.getComputedStyle(header);
    if (computed.position === "static") header.style.position = "relative";
    header.append(lights);
  }

  function decorateLogo(logo) {
    if (!logo || logo.querySelector(".xmas-logo-hat")) return;
    const computed = window.getComputedStyle(logo);
    if (computed.position === "static") logo.style.position = "relative";
    const hat = document.createElement("span");
    hat.className = "xmas-logo-hat";
    hat.setAttribute("aria-hidden", "true");
    logo.append(hat);
  }

  function markActiveNav() {
    const active = document.querySelector(".site-header .nav-links a.active, .site-nav a.active, nav a[aria-current='page']");
    if (active && !active.querySelector(".xmas-nav-star")) {
      const star = document.createElement("span");
      star.className = "xmas-nav-star";
      star.setAttribute("aria-hidden", "true");
      star.textContent = "✦";
      active.append(star);
    }
  }

  const header = document.querySelector(".site-header, .academic-header, .world-header, header");
  if (header) {
    addLights(header);
    decorateLogo(header.querySelector(".logo, .brand, [data-stellars-drawer-trigger]"));
  }
  document.querySelectorAll(".site-header .logo, .site-nav .logo").forEach(decorateLogo);
  markActiveNav();

  // Existing hero/card selectors are decorated only with absolute SVGs.
  const heroByPage = {
    home: [".home-hero"],
    lecturers: [".lecturers-hero", ".library-hero"],
    crewmates: [".crew-cosmic-hero", ".library-hero"],
    library: [".library-hero"],
    academic: [".academic-access-card", ".academic-grade-card"],
    radio: [".radio-hero"],
    birthday: [".birthday-hero"],
    world: [".world-header", ".world-intro"],
    study: [".study-hero"],
    suggestion: [".suggestion-hero"],
    tapin: [".tapin-hero"],
    letters: [".letters-hero"],
    eilien: ["#memoryBookSpread", "#pageTitle"],
    admin: [".panel"],
    hub: ["body"]
  };
  const cardByPage = {
    home: [".pulse-home-shell", ".quick-access-card"],
    lecturers: [".featured-lecturer", ".lecturer-card"],
    crewmates: [".crew-card", ".crewmate-card"],
    library: [".library-access-card", ".memory-card"],
    academic: [".academic-access-card", ".academic-grade-card", ".admin-module-card"],
    radio: [".radio-share-card", ".radio-song-card"],
    birthday: [".birthday-person-card", ".birthday-preview-card"],
    world: [".panel", ".task-panel", ".places-panel"],
    study: [".study-panel", ".study-folder-card"],
    suggestion: [".suggestion-panel", ".suggestion-card"],
    tapin: [".tapin-reminder-card", ".tapin-message"],
    letters: [".letters-compose-section", ".letters-card", ".private-mail-card"],
    eilien: ["#birthdayFlow", "#giftBoxArt", ".memory-page"],
    admin: [".panel"],
    hub: []
  };
  const heroAssets = ["tree.svg", "santa.svg", "star.svg", "reindeer.svg", "candy-cane.svg", "gift.svg"];
  const cardAssets = ["gift.svg", "star.svg", "scarf.svg", "candy-cane.svg", "tree.svg", "reindeer.svg"];

  function addSticker(element, asset, position, size) {
    if (!element || element.querySelector(":scope > .xmas-sticker, :scope > .st-christmas-sticker")) return;
    if (element.querySelector(".xmas-sticker, .st-christmas-sticker")) return;
    const computed = window.getComputedStyle(element);
    if (computed.position === "static") element.style.position = "relative";
    const image = document.createElement("img");
    image.className = "xmas-sticker " + position;
    image.src = "assets/christmas/" + asset;
    image.alt = "";
    image.draggable = false;
    image.loading = "lazy";
    image.style.setProperty("--xmas-sticker-size", size + "px");
    image.setAttribute("aria-hidden", "true");
    element.append(image);
  }

  const heroSelectors = heroByPage[page] || [".hero", "header"];
  let heroIndex = 0;
  heroSelectors.forEach(selector => {
    document.querySelectorAll(selector).forEach(element => {
      if (heroIndex >= 2) return;
      addSticker(element, heroAssets[heroIndex % heroAssets.length], heroIndex % 2 ? "bottom-right" : "top-right", heroIndex ? 42 : 48);
      heroIndex += 1;
    });
  });

  let cardIndex = 0;
  const cardSelectors = cardByPage[page] || [".card", ".panel"];
  cardSelectors.forEach(selector => {
    document.querySelectorAll(selector).forEach(element => {
      if (cardIndex >= 3) return;
      if (!element.querySelector(".xmas-sticker, .st-christmas-sticker")) {
        addSticker(element, cardAssets[cardIndex % cardAssets.length], cardIndex % 2 ? "bottom-right" : "top-right", 30);
        cardIndex += 1;
      }
    });
  });

  // Frame existing footers with a small snow lip and warm light line.
  document.querySelectorAll("footer").forEach(footer => {
    if (footer.querySelector(".xmas-footer-snowline")) return;
    const computed = window.getComputedStyle(footer);
    if (computed.position === "static") footer.style.position = "relative";
    const snowline = document.createElement("span");
    snowline.className = "xmas-footer-snowline";
    snowline.setAttribute("aria-hidden", "true");
    const lights = document.createElement("span");
    lights.className = "xmas-footer-lights";
    lights.setAttribute("aria-hidden", "true");
    footer.append(snowline, lights);
  });

  // Decorative snow globe sticker on existing loaders. Text and loader logic are untouched.
  const loader = document.querySelector("#stellars-loader, .memory-loader, .page-loader, .loading-screen");
  if (loader && !loader.querySelector(".xmas-loader-sticker")) {
    const computed = window.getComputedStyle(loader);
    if (computed.position === "static") loader.style.position = "relative";
    const image = document.createElement("img");
    image.className = "xmas-loader-sticker";
    image.src = "assets/christmas/tree.svg";
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    image.draggable = false;
    loader.append(image);
  }

  // Festive but still cartoonish SVGs for the six Cawu 2 placeholder slots.
  const xmasCrewArt = [
    '<svg viewBox="0 0 120 120" role="img" aria-label="A wrapped Christmas gift"><path d="M17 48H103V105H17Z" fill="#b92f43" stroke="#25304a" stroke-width="6"/><path d="M12 35H108V53H12Z" fill="#e9c46c" stroke="#25304a" stroke-width="6"/><path d="M53 36H67V105H53Z" fill="#fff9ed"/><path d="M60 35C25 39 26 7 44 10 55 11 60 26 60 35Z M60 35C96 39 95 7 77 10 66 11 60 26 60 35Z" fill="#176b47" stroke="#25304a" stroke-width="5"/><circle cx="60" cy="70" r="4" fill="#25304a"/><path d="M51 81Q60 89 69 81" fill="none" stroke="#25304a" stroke-width="4" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 120 120" role="img" aria-label="A smiling Christmas reindeer"><path d="M40 38Q19 24 24 7M29 18L10 12M29 27L9 31M80 38Q102 24 97 7M91 18L110 12M91 27L111 31" fill="none" stroke="#8b5a36" stroke-width="7" stroke-linecap="round"/><ellipse cx="60" cy="66" rx="37" ry="40" fill="#b77b49" stroke="#593c2b" stroke-width="6"/><ellipse cx="60" cy="81" rx="23" ry="17" fill="#f2d7b4"/><circle cx="46" cy="61" r="4" fill="#25304a"/><circle cx="74" cy="61" r="4" fill="#25304a"/><circle cx="60" cy="79" r="8" fill="#b92f43" stroke="#593c2b" stroke-width="3"/><path d="M49 91Q60 99 71 91" fill="none" stroke="#593c2b" stroke-width="4" stroke-linecap="round"/><path d="M38 26L48 34M82 26L72 34" stroke="#e9c46c" stroke-width="5"/></svg>',
    '<svg viewBox="0 0 120 120" role="img" aria-label="A cheerful snowman"><circle cx="60" cy="80" r="31" fill="#fff9ed" stroke="#25304a" stroke-width="6"/><circle cx="60" cy="40" r="23" fill="#fff9ed" stroke="#25304a" stroke-width="6"/><path d="M35 21H85L79 8H43Z" fill="#b92f43" stroke="#25304a" stroke-width="5"/><path d="M60 40L83 47L60 53Z" fill="#e9a24e" stroke="#25304a" stroke-width="3"/><circle cx="52" cy="34" r="3.5" fill="#25304a"/><circle cx="68" cy="34" r="3.5" fill="#25304a"/><path d="M51 47Q60 53 69 47" fill="none" stroke="#25304a" stroke-width="3"/><path d="M34 73Q60 87 86 72" fill="none" stroke="#176b47" stroke-width="9"/><circle cx="60" cy="79" r="3" fill="#25304a"/><circle cx="60" cy="94" r="3" fill="#25304a"/></svg>',
    '<svg viewBox="0 0 120 120" role="img" aria-label="A red and green Christmas stocking"><path d="M40 12H86V76Q86 89 101 93Q112 98 103 108H46Q19 108 20 87Q21 76 39 72Z" fill="#b92f43" stroke="#25304a" stroke-width="6" stroke-linejoin="round"/><path d="M38 12H88V31H38Z" fill="#fff9ed" stroke="#25304a" stroke-width="6"/><path d="M42 78Q58 91 83 81L91 94Q63 108 36 92Z" fill="#176b47"/><path d="M53 49L60 35L67 49L82 51L71 62L74 77L60 69L46 77L49 62L38 51Z" fill="#e9c46c" stroke="#25304a" stroke-width="3"/></svg>',
    '<svg viewBox="0 0 120 120" role="img" aria-label="A golden Christmas bell"><path d="M60 16Q31 16 31 54V76L20 91H100L89 76V54Q89 16 60 16Z" fill="#e9c46c" stroke="#25304a" stroke-width="6" stroke-linejoin="round"/><path d="M46 16Q60 3 74 16" fill="none" stroke="#25304a" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="98" r="8" fill="#b92f43" stroke="#25304a" stroke-width="4"/><circle cx="50" cy="54" r="4" fill="#fff9ed"/><circle cx="70" cy="54" r="4" fill="#fff9ed"/><path d="M52 67Q60 74 68 67" fill="none" stroke="#25304a" stroke-width="3" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 120 120" role="img" aria-label="A Christmas star with holly"><path d="M60 9L74 42L109 45L82 68L90 106L60 85L30 106L38 68L11 45L46 42Z" fill="#e9c46c" stroke="#25304a" stroke-width="6" stroke-linejoin="round"/><circle cx="51" cy="59" r="3.5" fill="#25304a"/><circle cx="69" cy="59" r="3.5" fill="#25304a"/><path d="M51 72Q60 80 69 72" fill="none" stroke="#25304a" stroke-width="4" stroke-linecap="round"/><path d="M17 20Q29 5 39 22Q25 30 17 20ZM28 31Q34 11 47 20Q44 34 28 31Z" fill="#176b47" stroke="#25304a" stroke-width="3"/><circle cx="33" cy="25" r="5" fill="#b92f43"/></svg>'
  ];
  if (body.classList.contains("crewmates-page")) {
    document.querySelectorAll(".crew-coming-soon-card .crew-coming-art").forEach((slot, index) => {
      if (slot.dataset.xmasArt === "true") return;
      slot.innerHTML = xmasCrewArt[index % xmasCrewArt.length];
      slot.dataset.xmasArt = "true";
    });
  }

  // Home tree art doubles as the hidden five-second snow-storm trigger.
  const treeArt = document.querySelector(".christmas-tree-art");
  if (treeArt) {
    treeArt.setAttribute("title", "Tap the tree for a little Christmas magic");
    treeArt.addEventListener("click", () => triggerSnowStorm());
  }

  // Snow particle field: three depth layers, adaptive density and pause while the tab is hidden.
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    snowCanvas.width = Math.round(width * dpr);
    snowCanvas.height = Math.round(height * dpr);
    snowCanvas.style.width = width + "px";
    snowCanvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mobile = width <= 760;
    const count = mobile ? 34 : 82;
    flakes = Array.from({ length: count }, () => makeFlake(width, height));
    stars = Array.from({ length: mobile ? 15 : 28 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: .5 + Math.random() * 1.3,
      phase: Math.random() * Math.PI * 2
    }));
  }
  function makeFlake(width, height) {
    const layer = Math.floor(Math.random() * 3);
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: [1, 1.8, 2.8][layer] + Math.random() * .6,
      speed: [.35, .7, 1.15][layer] + Math.random() * .35,
      drift: (Math.random() - .5) * [.25, .6, 1][layer],
      sway: Math.random() * Math.PI * 2,
      phase: Math.random() * 5,
      opacity: [.35, .55, .78][layer],
      layer
    };
  }
  function drawFlake(flake, wind, storm, pixelMode) {
    ctx.globalAlpha = Math.min(1, flake.opacity * (storm ? 1.15 : 1));
    ctx.fillStyle = "#fff9ed";
    const size = flake.radius * (storm ? 1.2 : 1);
    if (pixelMode) {
      ctx.fillRect(Math.round(flake.x), Math.round(flake.y), Math.max(2, Math.round(size * 2)), Math.max(2, Math.round(size * 2)));
      return;
    }
    if (flake.layer === 0) {
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, size, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.save();
    ctx.translate(flake.x, flake.y);
    ctx.rotate(flake.sway * .15);
    ctx.strokeStyle = "#fff9ed";
    ctx.lineWidth = flake.layer === 1 ? 1 : 1.35;
    ctx.beginPath();
    ctx.moveTo(0, -size * 2.2); ctx.lineTo(0, size * 2.2);
    ctx.moveTo(-size * 1.9, -size * 1.1); ctx.lineTo(size * 1.9, size * 1.1);
    ctx.moveTo(-size * 1.9, size * 1.1); ctx.lineTo(size * 1.9, -size * 1.1);
    ctx.stroke();
    ctx.restore();
  }
  function animateSnow(timestamp) {
    rafId = 0;
    if (!themeOn || reducedMotion || document.hidden || body.classList.contains("st-snow-paused")) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const storm = performance.now() < stormUntil;
    const wind = Math.sin(timestamp / 4300) * .32;
    ctx.clearRect(0, 0, width, height);

    stars.forEach(star => {
      const twinkle = .28 + (Math.sin(timestamp / 850 + star.phase) + 1) * .24;
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = "#f6dfa7";
      ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
    });

    const pixelMode = snowCanvas.dataset.pixelMode === "true";
    flakes.forEach(flake => {
      flake.sway += .012 + flake.layer * .003;
      flake.x += flake.drift + wind + Math.sin(flake.sway) * .16;
      flake.y += flake.speed * (storm ? 2.2 : 1);
      if (flake.y > height + 10) { flake.y = -10; flake.x = Math.random() * width; }
      if (flake.x < -10) flake.x = width + 10;
      if (flake.x > width + 10) flake.x = -10;
      drawFlake(flake, wind, storm, pixelMode);
    });

    if (!shootingStar && timestamp - lastMeteorAt > 10500 + Math.random() * 7500) {
      shootingStar = { x: width * (.55 + Math.random() * .4), y: height * Math.random() * .4, life: 0, max: 32 + Math.random() * 22 };
      lastMeteorAt = timestamp;
    }
    if (shootingStar) {
      const meteor = shootingStar;
      meteor.life += 1;
      ctx.globalAlpha = Math.max(0, 1 - meteor.life / meteor.max);
      const tail = ctx.createLinearGradient(meteor.x, meteor.y, meteor.x + 80, meteor.y + 36);
      tail.addColorStop(0, "rgba(255,249,237,0)");
      tail.addColorStop(1, "rgba(233,196,108,.95)");
      ctx.strokeStyle = tail; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(meteor.x, meteor.y); ctx.lineTo(meteor.x + 80, meteor.y + 36); ctx.stroke();
      meteor.x -= 5; meteor.y -= 2.2;
      if (meteor.life >= meteor.max) shootingStar = null;
    }
    ctx.globalAlpha = 1;
    rafId = window.requestAnimationFrame(animateSnow);
  }
  function startSnow() {
    if (reducedMotion || !themeOn || document.hidden || body.classList.contains("st-snow-paused") || rafId) return;
    snowCanvas.hidden = false;
    rafId = window.requestAnimationFrame(animateSnow);
  }
  function stopSnow() {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
    if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
  function triggerSnowStorm() {
    if (!themeOn || reducedMotion) return;
    stormUntil = performance.now() + 5000;
    body.classList.add("xmas-snow-storm");
    window.setTimeout(() => body.classList.remove("xmas-snow-storm"), 5100);
    if (!rafId && !document.hidden) startSnow();
    burstStars(window.innerWidth / 2, window.innerHeight * .25, 26);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopSnow();
    else startSnow();
  });
  if (oldSnowButton) {
    oldSnowButton.addEventListener("click", () => {
      window.setTimeout(() => {
        if (body.classList.contains("st-snow-paused")) stopSnow();
        else startSnow();
      }, 0);
    });
  }

  // Sparkle cursor is desktop-only and throttled.
  if (finePointer && !reducedMotion) {
    let lastSparkle = 0;
    document.addEventListener("pointermove", event => {
      const now = performance.now();
      if (now - lastSparkle < 110 || !themeOn) return;
      lastSparkle = now;
      const sparkle = document.createElement("span");
      sparkle.className = "xmas-burst-star";
      sparkle.textContent = Math.random() > .5 ? "❄" : "✦";
      sparkle.style.left = event.clientX + "px";
      sparkle.style.top = event.clientY + "px";
      sparkle.style.setProperty("--xmas-dx", (Math.random() * 20 - 10) + "px");
      sparkle.style.setProperty("--xmas-dy", "-23px");
      body.append(sparkle);
      window.setTimeout(() => sparkle.remove(), 980);
    }, { passive: true });
  }

  function burstStars(x, y, count = 22) {
    if (!themeOn || reducedMotion) return;
    const glyphs = ["✦", "✧", "❄", "★"];
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement("span");
      star.className = "xmas-burst-star";
      star.textContent = glyphs[i % glyphs.length];
      star.style.left = x + "px";
      star.style.top = y + "px";
      const angle = Math.PI * 2 * i / count;
      const distance = 35 + Math.random() * 85;
      star.style.setProperty("--xmas-dx", Math.cos(angle) * distance + "px");
      star.style.setProperty("--xmas-dy", Math.sin(angle) * distance + "px");
      body.append(star);
      window.setTimeout(() => star.remove(), 1050);
    }
  }

  // Tiny snow/star burst on ordinary buttons; gift reveal and theme controls keep their own feedback.
  document.addEventListener("click", event => {
    if (!themeOn || reducedMotion) return;
    const button = event.target.closest("button");
    if (!button || button.classList.contains("xmas-global-control")) return;
    if (button.id === "christmasGiftButton" || button.closest(".crew-coming-soon-card")) return;
    const rect = button.getBoundingClientRect();
    burstStars(rect.left + rect.width / 2, rect.top + rect.height / 2, 7);
  }, { passive: true });

  function santaFlyby() {
    if (!themeOn || reducedMotion) return;
    const sleigh = document.createElement("div");
    sleigh.className = "xmas-santa-flyby";
    sleigh.setAttribute("aria-hidden", "true");
    const image = document.createElement("img");
    image.src = "assets/christmas/santa.svg";
    image.alt = "";
    const reindeer = document.createElement("img");
    reindeer.className = "xmas-flyby-reindeer";
    reindeer.src = "assets/christmas/reindeer.svg";
    reindeer.alt = "";
    sleigh.append(image, reindeer);
    body.append(sleigh);
    window.setTimeout(() => sleigh.remove(), 4400);
    burstStars(window.innerWidth * .5, window.innerHeight * .22, 35);
    triggerSnowStorm();
  }

  // Five logo taps are counted only on the Home page; on subpages its normal Home link stays instant.
  const logo = document.querySelector(".site-header .logo, .site-nav .logo, [data-stellars-drawer-trigger]");
  if (logo) {
    let taps = 0;
    let resetTimer = 0;
    logo.addEventListener("click", event => {
      if (page !== "home") return;
      // On Home the logo already points to the current page, so keep the user here while counting taps.
      event.preventDefault();
      taps += 1;
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => { taps = 0; }, 1900);
      if (taps >= 5) {
        event.preventDefault();
        taps = 0;
        santaFlyby();
        playBell();
      }
    });
  }

  // Konami code: up, up, down, down, left, right, left, right, B, A.
  const konami = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
  let keyIndex = 0;
  document.addEventListener("keydown", event => {
    if (!themeOn) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === konami[keyIndex]) {
      keyIndex += 1;
      if (keyIndex === konami.length) {
        keyIndex = 0;
        triggerSnowStorm();
        santaFlyby();
      }
    } else {
      keyIndex = key === konami[0] ? 1 : 0;
    }
  });

  // Bell sounds are opt-in and only play for deliberate buttons/important actions.
  document.addEventListener("click", event => {
    if (!soundOn || !themeOn) return;
    const control = event.target.closest("button, .button, .site-account-button");
    if (!control || control.classList.contains("xmas-global-control")) return;
    playBell();
  }, { passive: true });

  // Chapter/page transitions are kept native; no click interception or delayed navigation.

  // Initial state, after existing legacy Christmas decoration scripts have run.
  applyTheme(themeOn);
  if (themeOn && !reducedMotion) startSnow();
})();