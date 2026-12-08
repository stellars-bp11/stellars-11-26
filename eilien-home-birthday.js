const EILIEN_REVEAL_AT = Date.UTC(2026, 11, 13, 5, 0, 0); // 13 Dec 2026, 12:00 WIB

let countdownTimer = null;

export function showEilienBirthdayLauncher() {
  const launcher = document.getElementById("eilienBirthdayLauncher");
  const button = document.getElementById("eilienBirthdayLauncherButton");
  const action = document.getElementById("eilienBirthdayLauncherAction");
  if (!launcher || !button) return;

  launcher.hidden = false;
  if (launcher.dataset.initialized === "true") {
    requestAnimationFrame(() => launcher.classList.add("is-visible"));
    return;
  }
  launcher.dataset.initialized = "true";

  const units = {
    days: launcher.querySelector('[data-count-unit="days"]'),
    hours: launcher.querySelector('[data-count-unit="hours"]'),
    minutes: launcher.querySelector('[data-count-unit="minutes"]'),
    seconds: launcher.querySelector('[data-count-unit="seconds"]')
  };

  const pad = value => String(value).padStart(2, "0");

  function updateCountdown() {
    const remainingMs = EILIEN_REVEAL_AT - Date.now();

    if (remainingMs <= 0) {
      Object.values(units).forEach(node => {
        if (node) node.textContent = "00";
      });
      launcher.classList.add("is-ready");
      if (action) action.innerHTML = 'Open your surprise <span aria-hidden="true">↗</span>';
      if (countdownTimer !== null) {
        window.clearInterval(countdownTimer);
        countdownTimer = null;
      }
      return;
    }

    const totalSeconds = Math.floor(remainingMs / 1000);
    const values = {
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor((totalSeconds % 86400) / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60
    };

    Object.entries(values).forEach(([key, value]) => {
      if (units[key]) units[key].textContent = key === "days" ? String(value) : pad(value);
    });
  }

  updateCountdown();
  if (countdownTimer === null && Date.now() < EILIEN_REVEAL_AT) {
    countdownTimer = window.setInterval(updateCountdown, 1000);
  }

  if (button.dataset.navigationBound !== "true") {
    button.dataset.navigationBound = "true";
    button.addEventListener("click", () => {
      window.location.assign("eilien-dec13.html");
    });
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => launcher.classList.add("is-visible"));
  });
}

export function hideEilienBirthdayLauncher() {
  const launcher = document.getElementById("eilienBirthdayLauncher");
  if (countdownTimer !== null) {
    window.clearInterval(countdownTimer);
    countdownTimer = null;
  }
  if (launcher) {
    launcher.classList.remove("is-visible", "is-ready");
    launcher.hidden = true;
    launcher.dataset.initialized = "false";
  }
}
