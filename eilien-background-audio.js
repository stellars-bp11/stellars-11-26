(() => {
  "use strict";

  const player = document.getElementById("birthdayAudioPlayer");
  const toggle = document.getElementById("birthdayAudioToggle");
  const icon = document.getElementById("birthdayAudioToggleIcon");
  const label = document.getElementById("birthdayAudioToggleLabel");
  const status = document.getElementById("birthdayAudioStatus");

  if (!player || !toggle || !icon || !label || !status) return;

  const videoId = "5YlJt5EYrlM";

  function closePlayer() {
    player.replaceChildren();
    player.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Buka pemutar musik");
    icon.textContent = "▶";
    label.textContent = "Play music";
    status.textContent = "La La Lost You — NIKI (Live Acoustic)";
  }

  function openPlayer() {
    const frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + videoId + "?autoplay=1&playsinline=1&rel=0";
    frame.title = "NIKI - La La Lost You (Live) | Acoustic Sessions";
    frame.loading = "lazy";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;

    player.replaceChildren(frame);
    player.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Tutup pemutar musik");
    icon.textContent = "♫";
    label.textContent = "Hide music";
    status.textContent = "Pemutar YouTube terbuka — tekan Play pada videonya";
  }

  toggle.addEventListener("click", () => {
    if (player.hidden) openPlayer();
    else closePlayer();
  });
})();
