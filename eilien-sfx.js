(() => {
  "use strict";

  const toggle = document.getElementById("birthdaySfxToggle");
  const toggleLabel = document.getElementById("birthdaySfxToggleLabel");
  if (!toggle) return;

  const STORAGE_KEY = "stellars-eilien-sfx-enabled-v1";
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let enabled = true;
  let audioContext = null;
  let masterGain = null;
  let lastSoundAt = Object.create(null);

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "off") enabled = false;
  } catch (_) {
    // Sound effects still work when storage is unavailable.
  }

  function syncToggle() {
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.setAttribute("aria-label", enabled ? "Matikan sound effects" : "Nyalakan sound effects");
    toggle.title = enabled ? "Sound effects on" : "Sound effects off";
    if (toggleLabel) toggleLabel.textContent = enabled ? "SFX On" : "SFX Off";
    toggle.classList.toggle("is-muted", !enabled);
  }

  function getAudioContext() {
    if (!AudioContextClass) return null;
    if (!audioContext) {
      audioContext = new AudioContextClass();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.17;
      masterGain.connect(audioContext.destination);
    }
    return audioContext;
  }

  function tone(frequency, delay, duration, level, wave = "sine", endFrequency = frequency) {
    const ctx = getAudioContext();
    if (!ctx || !masterGain) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(Math.max(1, frequency), start);
    if (endFrequency !== frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(level, start + Math.min(0.025, duration * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.025);
  }

  function noise(duration, delay, level, filterType, startFrequency, endFrequency) {
    const ctx = getAudioContext();
    if (!ctx || !masterGain) return;
    const start = ctx.currentTime + delay;
    const frameCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      const fade = 1 - i / frameCount;
      samples[i] = (Math.random() * 2 - 1) * fade;
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = buffer;
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, startFrequency), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(level, start + Math.min(0.035, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  function play(name) {
    if (!enabled || !AudioContextClass) return;
    const now = performance.now();
    if (lastSoundAt[name] && now - lastSoundAt[name] < 110) return;
    lastSoundAt[name] = now;

    const ctx = getAudioContext();
    if (!ctx) return;
    const startSound = () => {
      if (!enabled || !audioContext || audioContext.state !== "running") return;
      switch (name) {
        case "page":
          noise(0.27, 0, 0.23, "bandpass", 1500, 520);
          tone(440, 0.015, 0.18, 0.045, "sine", 330);
          break;
        case "camera":
          noise(0.055, 0, 0.28, "highpass", 1900, 900);
          tone(1180, 0.005, 0.075, 0.065, "triangle", 760);
          tone(620, 0.045, 0.12, 0.028, "sine", 470);
          break;
        case "sparkle":
          tone(740, 0, 0.27, 0.055, "sine");
          tone(988, 0.055, 0.3, 0.047, "sine");
          tone(1244, 0.11, 0.34, 0.04, "sine");
          break;
        case "letter":
          noise(0.19, 0, 0.16, "lowpass", 1150, 430);
          tone(523, 0.045, 0.36, 0.05, "sine");
          tone(659, 0.12, 0.4, 0.035, "sine");
          break;
        case "ribbon":
          noise(0.2, 0, 0.19, "lowpass", 850, 280);
          tone(294, 0.045, 0.22, 0.045, "triangle", 392);
          break;
        case "reveal":
          tone(523, 0, 0.42, 0.055, "sine");
          tone(659, 0.075, 0.46, 0.05, "sine");
          tone(784, 0.15, 0.5, 0.045, "sine");
          tone(1046, 0.23, 0.62, 0.035, "sine");
          break;
        case "blow":
          noise(0.48, 0, 0.22, "lowpass", 900, 170);
          tone(392, 0.22, 0.48, 0.035, "sine", 294);
          break;
        case "wish":
          noise(0.46, 0, 0.18, "lowpass", 460, 1500);
          tone(523, 0.18, 0.48, 0.045, "sine");
          tone(784, 0.32, 0.58, 0.04, "sine");
          break;
        case "launch":
          noise(0.85, 0, 0.2, "bandpass", 360, 1900);
          tone(523, 0.12, 0.56, 0.047, "sine");
          tone(659, 0.23, 0.62, 0.042, "sine");
          tone(784, 0.35, 0.7, 0.038, "sine");
          tone(1046, 0.5, 0.82, 0.032, "sine");
          break;
        case "finale":
          tone(392, 0, 0.72, 0.05, "sine");
          tone(494, 0.1, 0.78, 0.047, "sine");
          tone(587, 0.2, 0.84, 0.042, "sine");
          tone(784, 0.34, 1.05, 0.038, "sine");
          tone(988, 0.48, 1.15, 0.03, "sine");
          break;
      }
    };

    if (ctx.state === "running") {
      startSound();
    } else {
      ctx.resume().then(startSound).catch(() => {});
    }
  }

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    try {
      window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
    } catch (_) {}
    syncToggle();
    if (enabled) play("sparkle");
  });

  // Keep the soundtrack and SFX independent. Effects only run after a real
  // interaction, so browser autoplay restrictions are respected.
  document.addEventListener("click", event => {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target) return;
    if (target.closest("#birthdaySfxToggle, #birthdayAudioToggle")) return;

    const button = target.closest("button");
    if (button?.disabled) return;

    if (target.closest("#scrapbookEnterButton, #letterToggleButton")) {
      play("page");
    } else if (target.closest("#memoryNextButton, #memoryPreviousButton, #timeCapsuleContinue, #childhoodPhotoClose, #replayChildhoodMemoriesButton")) {
      play("page");
    } else if (target.closest(".memory-sticker, .sneakpeek-card, #skipChildhoodLetterTyping, #postCreditTrigger, #wishContinueButton, #physicalLetterDoneButton")) {
      if (target.closest(".memory-sticker")?.dataset.dragged === "true") return;
      play("sparkle");
    } else if (target.closest(".childhood-photo, .time-capsule-card")) {
      play("camera");
    } else if (target.closest("#giftUntieButton")) {
      play("ribbon");
    } else if (target.closest("#giftOpenBoxButton")) {
      play("reveal");
    } else if (target.closest("#openDigitalLetterButton, #secretEnvelopeButton")) {
      play("letter");
    } else if (target.closest("#secretEnvelopeNoteClose")) {
      play("page");
    } else if (target.closest("#wishBlowButton")) {
      play("blow");
    } else if (target.closest("#wishAgainButton")) {
      play("page");
    } else if (target.closest("#wishLastPageButton")) {
      play("finale");
    } else if (target.closest("#finalWallLetterButton")) {
      play("sparkle");
    } else if (target.closest(".gift-answer-button")) {
      const answer = button?.dataset.answer;
      if (answer === "pink" || answer === "black-white") play("sparkle");
    }
  }, true);

  document.addEventListener("submit", event => {
    if (event.target?.id === "wishJarForm") {
      const input = document.getElementById("wishJarInput");
      if (input && input.value.trim()) play("wish");
    }
  }, true);

  // Add the airy rising sound at the exact moment the wish-star takes flight.
  const wishStar = document.getElementById("wishFlightStar");
  if (wishStar && "MutationObserver" in window) {
    let hasLaunched = false;
    const observer = new MutationObserver(() => {
      const launching = wishStar.classList.contains("is-launching");
      if (launching && !hasLaunched) play("launch");
      hasLaunched = launching;
    });
    observer.observe(wishStar, { attributes: true, attributeFilter: ["class"] });
  }

  // Page swipes and keyboard turns get the same quiet page sound as the buttons.
  const book = document.getElementById("memoryBookSpread");
  let swipeStart = null;
  book?.addEventListener("pointerdown", event => {
    if (event.target.closest("button, .memory-draggable")) return;
    swipeStart = event.clientX;
  }, { passive: true });
  book?.addEventListener("pointerup", event => {
    if (swipeStart === null) return;
    const distance = event.clientX - swipeStart;
    swipeStart = null;
    if (Math.abs(distance) > 55) play("page");
  }, { passive: true });
  book?.addEventListener("pointercancel", () => { swipeStart = null; }, { passive: true });
  book?.addEventListener("keydown", event => {
    if (event.target.closest("button")) return;
    if (event.key === "ArrowRight" && !document.getElementById("memoryNextButton")?.disabled) play("page");
    if (event.key === "ArrowLeft" && !document.getElementById("memoryPreviousButton")?.disabled) play("page");
  }, true);

  syncToggle();
})();