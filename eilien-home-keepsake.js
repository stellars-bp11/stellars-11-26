export function showEilienKeepsakeLauncher() {
  const launcher = document.getElementById("eilienKeepsakeLauncher");
  if (!launcher) return;
  launcher.hidden = false;
  requestAnimationFrame(() => launcher.classList.add("is-visible"));
}

export function hideEilienKeepsakeLauncher() {
  const launcher = document.getElementById("eilienKeepsakeLauncher");
  if (!launcher) return;
  launcher.classList.remove("is-visible");
  launcher.hidden = true;
}
