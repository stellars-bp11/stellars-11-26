(() => {
  "use strict";

  const countdownView = document.getElementById("countdownView");
  const surpriseView = document.getElementById("surpriseView");
  const openNoteButton = document.getElementById("openNoteButton");

  // 13 December 2026, 12:00 in Asia/Jakarta (UTC+7).
  const revealAt = Date.UTC(2026, 11, 13, 5, 0, 0);
  // Midnight clue unlocks 12 hours before the scrapbook opens:
  // 13 Dec 2026, 00:00 WIB (UTC+7) = 12 Dec 2026, 17:00 UTC.
  const midnightSignalAt = Date.UTC(2026, 11, 12, 17, 0, 0);
  const previewRequested = new URLSearchParams(window.location.search).get("preview") === "1";
  const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
  const previewMode = previewRequested && isLocalHost;

  const clock = {
    days: document.getElementById("days"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds")
  };

  let timerId = null;

  const midnightSignal = document.getElementById("midnightSignal");
  const midnightSignalState = document.getElementById("midnightSignalState");
  const midnightClockLabel = document.getElementById("midnightClockLabel");
  const midnightHours = document.getElementById("midnightHours");
  const midnightMinutes = document.getElementById("midnightMinutes");
  const midnightSeconds = document.getElementById("midnightSeconds");
  const midnightSignalMessage = document.getElementById("midnightSignalMessage");
  const midnightSignalButton = document.getElementById("midnightSignalButton");
  const midnightPlayerWrap = document.getElementById("midnightPlayerWrap");
  let midnightUnlocked = false;

  function updateMidnightSignal() {
    if (!midnightSignal) return;
    const remainingMs = midnightSignalAt - Date.now();
    if (remainingMs <= 0) {
      if (!midnightUnlocked) {
        midnightUnlocked = true;
        midnightSignal.dataset.unlocked = "true";
        if (midnightSignalState) midnightSignalState.textContent = "SIGNAL RECEIVED";
        if (midnightClockLabel) midnightClockLabel.textContent = "THE SIGNAL HAS ARRIVED";
        if (midnightSignalMessage) {
          midnightSignalMessage.textContent = "00:00 WIB. A little clue has arrived. The full scrapbook opens at 12:00 WIB.";
        }
        if (midnightSignalButton) {
          midnightSignalButton.disabled = false;
          midnightSignalButton.textContent = "Open the midnight signal ↗";
        }
      }
      if (midnightHours) midnightHours.textContent = "00";
      if (midnightMinutes) midnightMinutes.textContent = "00";
      if (midnightSeconds) midnightSeconds.textContent = "00";
      return;
    }
    const totalSeconds = Math.floor(remainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (midnightHours) midnightHours.textContent = pad(hours);
    if (midnightMinutes) midnightMinutes.textContent = pad(minutes);
    if (midnightSeconds) midnightSeconds.textContent = pad(seconds);
  }

  midnightSignalButton?.addEventListener("click", () => {
    if (!midnightUnlocked || !midnightPlayerWrap || !midnightSignal) return;
    const videoId = (midnightSignal.dataset.youtubeId || "").trim();
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      if (midnightSignalMessage) {
        midnightSignalMessage.textContent = "The signal is awake. Its video is still being connected.";
      }
      midnightSignalButton.textContent = "Video link is still encrypted";
      midnightSignalButton.disabled = true;
      return;
    }
    const frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + videoId + "?rel=0&playsinline=1";
    frame.title = "The midnight mystery video";
    frame.loading = "lazy";
    frame.allow = "accelerometer; autoplay; encrypted-media; picture-in-picture; web-share";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    midnightPlayerWrap.replaceChildren(frame);
    midnightPlayerWrap.hidden = false;
    midnightSignalButton.disabled = true;
    midnightSignalButton.textContent = "Signal opened ✓";
    midnightPlayerWrap.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "center"
    });
  });

  function revealPage() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    countdownView.hidden = true;
    surpriseView.hidden = false;
    const entryGate = document.getElementById("scrapbookEntryGate");
    if (entryGate) {
      entryGate.hidden = false;
      surpriseView.classList.add("is-entry-pending");
      Array.from(surpriseView.children).forEach(child => {
        if (child !== entryGate) child.inert = true;
      });
      entryGate.querySelector("#scrapbookEntryTitle")?.focus({ preventScroll: true });
    }
    document.title = "For Eilien ✿";
  }

  const scrapbookEnterButton = document.getElementById("scrapbookEnterButton");
  scrapbookEnterButton?.addEventListener("click", () => {
    const entryGate = document.getElementById("scrapbookEntryGate");
    if (entryGate) entryGate.hidden = true;
    surpriseView.classList.remove("is-entry-pending");
    Array.from(surpriseView.children).forEach(child => { child.inert = false; });
    document.getElementById("pageTitle")?.focus({ preventScroll: true });
  });

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function updateCountdown() {
    updateMidnightSignal();
    const remainingMs = revealAt - Date.now();
    if (remainingMs <= 0) {
      revealPage();
      return;
    }

    const remainingSeconds = Math.floor(remainingMs / 1000);
    const days = Math.floor(remainingSeconds / 86400);
    const hours = Math.floor((remainingSeconds % 86400) / 3600);
    const minutes = Math.floor((remainingSeconds % 3600) / 60);
    const seconds = remainingSeconds % 60;

    clock.days.textContent = pad(days);
    clock.hours.textContent = pad(hours);
    clock.minutes.textContent = pad(minutes);
    clock.seconds.textContent = pad(seconds);
  }

  if (previewMode || Date.now() >= revealAt) {
    revealPage();
  } else {
    countdownView.hidden = false;
    surpriseView.hidden = true;
    updateCountdown();
    timerId = window.setInterval(updateCountdown, 1000);
  }

  document.querySelectorAll("[data-sneakpeek]").forEach(card => {
    const details = card.querySelector(".sneakpeek-card-detail");
    const hint = card.querySelector(".sneakpeek-card-hint");

    card.addEventListener("click", () => {
      const isOpen = card.getAttribute("aria-expanded") === "true";
      card.setAttribute("aria-expanded", String(!isOpen));
      card.classList.toggle("is-open", !isOpen);
      if (details) details.hidden = isOpen;
      if (hint) hint.textContent = isOpen ? "tap to peek ↗" : "tap to close ↑";
    });
  });

  openNoteButton?.addEventListener("click", event => {
    event.preventDefault();
    document.getElementById("little-note")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "center"
    });
  });

  const letterInteraction = document.getElementById("letterInteraction");
  const letterToggleButton = document.getElementById("letterToggleButton");
  const letterButtonLabel = document.getElementById("letterButtonLabel");
  const letterPaper = document.getElementById("letterPaper");
  const letterHint = document.getElementById("letterHint");

  letterToggleButton?.addEventListener("click", () => {
    const isOpen = letterInteraction.classList.toggle("is-open");
    letterToggleButton.setAttribute("aria-expanded", String(isOpen));
    letterPaper?.setAttribute("aria-hidden", String(!isOpen));
    if (letterButtonLabel) {
      letterButtonLabel.textContent = isOpen ? "Tutup surat" : "Buka surat";
    }
    if (letterHint) {
      letterHint.textContent = isOpen
        ? "Surat kecil ini sudah terbuka. Tekan lagi untuk menutupnya."
        : "Tekan tombolnya untuk membuka amplop.";
    }
  });
})();
