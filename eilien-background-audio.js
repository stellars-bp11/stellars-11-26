(() => {
  "use strict";

  const audio = document.getElementById("birthdayBackgroundAudio");
  const toggle = document.getElementById("birthdayAudioToggle");
  const icon = document.getElementById("birthdayAudioToggleIcon");
  const label = document.getElementById("birthdayAudioToggleLabel");
  const status = document.getElementById("birthdayAudioStatus");

  if (!audio || !toggle || !icon || !label || !status) return;

  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0.48;

  function syncAudioControl() {
    const isPlaying = !audio.paused && !audio.ended;
    toggle.setAttribute("aria-pressed", String(isPlaying));
    toggle.setAttribute("aria-label", isPlaying ? "Jeda musik latar" : "Putar musik latar");
    icon.textContent = isPlaying ? "Ⅱ" : "▶";
    label.textContent = isPlaying ? "Music on" : "Play music";
    status.textContent = isPlaying
      ? "Musik sedang diputar"
      : "Ketuk Play bila suara otomatis diblokir";
  }

  audio.addEventListener("play", syncAudioControl);
  audio.addEventListener("pause", syncAudioControl);
  audio.addEventListener("ended", syncAudioControl);
  audio.addEventListener("error", () => {
    status.textContent = "File musik belum termuat";
    label.textContent = "Play music";
  });

  toggle.addEventListener("click", async () => {
    if (audio.paused) {
      try {
        await audio.play();
      } catch (error) {
        status.textContent = "Musik belum bisa diputar di browser ini";
      }
    } else {
      audio.pause();
    }
    syncAudioControl();
  });

  // Try once as soon as this page finishes loading. No click elsewhere on the
  // page will unexpectedly start the soundtrack.
  (async () => {
    try {
      await audio.play();
      syncAudioControl();
    } catch (error) {
      syncAudioControl();
      status.textContent = "Ketuk Play bila autoplay diblokir browser";
    }
  })();
})();
