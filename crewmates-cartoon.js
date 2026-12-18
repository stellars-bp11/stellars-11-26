/* =========================================================
   STELLARS CREWMATES — CARTOON SPACE INTERACTIONS
   Vanilla JS only. Safe fallback for reduced motion / older browsers.
========================================================= */
(() => {
  "use strict";

  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  body.classList.add("crew-js-ready");

  // Launch countdown: keep the original page loader element and reveal the page safely.
  const loader = document.getElementById("stellars-loader");
  const loaderText = document.getElementById("loader-teks");
  const countdown = ["3", "2", "1", "LAUNCH!"];
  let loaderHidden = false;
  const startedAt = Date.now();
  function hideLoader() {
    if (loaderHidden || !loader) return;
    loaderHidden = true;
    loader.classList.add("hilang");
    window.setTimeout(() => { loader.hidden = true; }, 480);
    document.documentElement.classList.add("crew-page-ready");
  }
  if (loaderText && !reduceMotion) {
    countdown.forEach((label, index) => {
      window.setTimeout(() => {
        if (!loaderHidden && loaderText) {
          loaderText.textContent = label;
          loaderText.style.animation = "none";
          void loaderText.offsetWidth;
          loaderText.style.animation = "";
        }
      }, index * 430);
    });
  } else if (loaderText) {
    loaderText.textContent = "LAUNCH!";
  }
  const minLoaderTime = reduceMotion ? 250 : 1850;
  const finishOnLoad = () => window.setTimeout(hideLoader, Math.max(0, minLoaderTime - (Date.now() - startedAt)));
  if (document.readyState === "complete") finishOnLoad();
  else window.addEventListener("load", finishOnLoad, { once: true });
  window.setTimeout(hideLoader, 6500);

  // Make the hero title bounce in letter-by-letter without losing its accessible name.
  const heroTitle = document.querySelector(".crew-cosmic-hero h1");
  if (heroTitle && !reduceMotion) {
    const label = heroTitle.textContent.trim();
    heroTitle.setAttribute("aria-label", label);
    heroTitle.innerHTML = [...label].map((char, index) => {
      const safeChar = char === " " ? "&nbsp;" : char;
      return '<span class="hero-letter" aria-hidden="true" style="--letter-i:' + index + '">' + safeChar + '</span>';
    }).join("");
  }

  // Build accessible flip cards from the current photo + info slots.
  const cards = [...document.querySelectorAll(".crew-coming-soon-card")];
  cards.forEach((card, index) => {
    const photo = card.querySelector(".crew-photo");
    const info = card.querySelector(".crew-info");
    if (!photo || !info || card.dataset.enhanced === "true") return;
    card.dataset.enhanced = "true";
    card.dataset.revealIndex = String(index);

    const tilt = document.createElement("div");
    tilt.className = "crew-card-tilt";
    const flipper = document.createElement("div");
    flipper.className = "crew-card-flipper";
    const front = document.createElement("div");
    front.className = "crew-card-face crew-card-front";
    front.append(photo, info);
    const back = document.createElement("div");
    back.className = "crew-card-face crew-card-back";
    back.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6 L61 36 L93 39 L69 60 L77 92 L50 74 L23 92 L31 60 L7 39 L39 36Z" fill="#FFE36E" stroke="#1A2042" stroke-width="6" stroke-linejoin="round"/><circle cx="42" cy="51" r="3" fill="#1A2042"/><circle cx="59" cy="51" r="3" fill="#1A2042"/><path d="M42 62 Q50 70 59 62" fill="none" stroke="#1A2042" stroke-width="4" stroke-linecap="round"/></svg><strong>REVEAL SOON!</strong><span>Your next crewmate is still a mystery.</span>';
    flipper.append(front, back);
    tilt.append(flipper);
    card.replaceChildren(tilt);
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", "false");
    card.setAttribute("aria-label", "Identity Under Wraps. Activate to reveal a surprise.");
    card.dataset.scrollReveal = "pending";

    const flip = () => {
      const isFlipped = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", String(isFlipped));
      card.setAttribute("aria-label", isFlipped ? "Reveal soon. Activate to return to Identity Under Wraps." : "Identity Under Wraps. Activate to reveal a surprise.");
      if (!reduceMotion) burstAt(card.getBoundingClientRect().left + card.offsetWidth / 2, card.getBoundingClientRect().top + 100, 9);
    };
    card.addEventListener("click", (event) => {
      if (event.target.closest("a,button")) return;
      flip();
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        flip();
      }
    });

    if (isFinePointer && !reduceMotion) {
      card.addEventListener("pointermove", (event) => {
        if (card.classList.contains("is-flipped")) return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        tilt.style.setProperty("--tilt-x", ((x - .5) * 11).toFixed(2) + "deg");
        tilt.style.setProperty("--tilt-y", ((.5 - y) * 10).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", () => {
        tilt.style.setProperty("--tilt-x", "0deg");
        tilt.style.setProperty("--tilt-y", "0deg");
      });
    }
  });

  // Scroll reveal with small stagger; show everything if IntersectionObserver is unavailable.
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const card = entry.target;
        const index = Number(card.dataset.revealIndex || 0);
        window.setTimeout(() => card.classList.add("is-revealed"), (index % 3) * 95);
        observer.unobserve(card);
      });
    }, { threshold: .12, rootMargin: "0px 0px -35px 0px" });
    cards.forEach(card => revealObserver.observe(card));
  } else {
    cards.forEach(card => card.classList.add("is-revealed"));
  }

  // Small sparkle burst used by card flips and the Stellars logo easter egg.
  function burstAt(x, y, count = 24) {
    if (reduceMotion) return;
    const symbols = ["✦", "✧", "★", "✺"];
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement("span");
      star.className = "cosmic-burst-star";
      star.textContent = symbols[i % symbols.length];
      star.style.left = x + "px";
      star.style.top = y + "px";
      const angle = (Math.PI * 2 * i) / count;
      const distance = 45 + Math.random() * 95;
      star.style.setProperty("--dx", Math.cos(angle) * distance + "px");
      star.style.setProperty("--dy", Math.sin(angle) * distance + "px");
      document.body.append(star);
      window.setTimeout(() => star.remove(), 1050);
    }
  }

  // Desktop cursor trail: tiny stars only, throttled to avoid excess DOM work.
  if (isFinePointer && !reduceMotion) {
    let lastSparkle = 0;
    window.addEventListener("pointermove", (event) => {
      const now = performance.now();
      if (now - lastSparkle < 85) return;
      lastSparkle = now;
      const star = document.createElement("span");
      star.className = "cosmic-cursor-star";
      star.textContent = Math.random() > .5 ? "✦" : "✧";
      star.style.left = event.clientX + "px";
      star.style.top = event.clientY + "px";
      document.body.append(star);
      window.setTimeout(() => star.remove(), 750);
    }, { passive: true });
  }

  // Ambient meteor: infrequent and lightweight.
  function scheduleMeteor() {
    if (reduceMotion || document.hidden) return;
    window.setTimeout(() => {
      if (!document.hidden) {
        const meteor = document.createElement("span");
        meteor.className = "cosmic-meteor";
        meteor.style.top = (8 + Math.random() * 28) + "%";
        document.body.append(meteor);
        window.setTimeout(() => meteor.remove(), 1700);
      }
      scheduleMeteor();
    }, 6500 + Math.random() * 6500);
  }
  scheduleMeteor();

  // Party mode button.
  const partyButton = document.getElementById("partyModeToggle");
  function partyBurst() {
    if (reduceMotion) return;
    const palette = ["#B99AFF", "#FF86C8", "#FFE36E", "#7DE0F4", "#FF8A55"];
    for (let i = 0; i < 36; i += 1) {
      const bit = document.createElement("span");
      bit.className = "cosmic-party-bit";
      bit.style.left = Math.random() * 100 + "vw";
      bit.style.top = (-25 - Math.random() * 100) + "px";
      bit.style.background = palette[i % palette.length];
      bit.style.setProperty("--fall-x", (Math.random() * 180 - 90) + "px");
      bit.style.animationDelay = Math.random() * .6 + "s";
      document.body.append(bit);
      window.setTimeout(() => bit.remove(), 3000);
    }
  }
  if (partyButton) {
    partyButton.addEventListener("click", () => {
      const active = body.classList.toggle("party-mode");
      partyButton.setAttribute("aria-pressed", String(active));
      partyButton.innerHTML = active ? '<span aria-hidden="true">✦</span> Party mode: ON' : '<span aria-hidden="true">✦</span> Party mode';
      if (active) partyBurst();
    });
  }

  // Five quick taps on the Stellars logo: harmless sparkle shower.
  const logo = document.querySelector(".site-header .logo");
  if (logo) {
    let taps = 0;
    let resetTimer;
    logo.addEventListener("click", () => {
      taps += 1;
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => { taps = 0; }, 1800);
      if (taps >= 5) {
        taps = 0;
        burstAt(window.innerWidth / 2, window.innerHeight / 3, 48);
        partyBurst();
      }
    });
  }

  // Chapter links animate before navigating; hrefs remain the real navigation target.
  document.querySelectorAll(".crew-era-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (reduceMotion || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = link.getAttribute("href");
      if (!href || link.classList.contains("is-active")) return;
      event.preventDefault();
      const transition = document.querySelector(".cosmic-transition");
      if (transition) transition.classList.add("is-active");
      window.setTimeout(() => { window.location.href = href; }, 430);
    });
  });

  // Very light parallax for the background ornaments.
  if (isFinePointer && !reduceMotion) {
    let framePending = false;
    window.addEventListener("pointermove", (event) => {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(() => {
        const x = (event.clientX / window.innerWidth - .5) * 10;
        const y = (event.clientY / window.innerHeight - .5) * 10;
        body.style.setProperty("--parallax-x", x.toFixed(2) + "px");
        body.style.setProperty("--parallax-y", y.toFixed(2) + "px");
        framePending = false;
      });
    }, { passive: true });
  }
})();