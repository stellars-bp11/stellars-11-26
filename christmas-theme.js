(() => {
  const filename = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  const pageByFile = {
    "index.html": "home",
    "": "home",
    "hub.html": "study",
    "library.html": "library",
    "crewmates.html": "crewmates",
    "lecturers.html": "lecturers",
    "academic.html": "academic",
    "world.html": "world",
    "radio.html": "radio",
    "birthday.html": "birthday",
    "study-corner.html": "study",
    "letters.html": "letters",
    "suggestion-box.html": "suggestion",
    "eilien-dec13.html": "eilien"
  };
  const page = pageByFile[filename] || "home";
  const body = document.body;
  if (!body) return;

  body.classList.add("christmas-page", "christmas-" + page);

  const browserColors = {
    home: "#173c32", library: "#3c604e", crewmates: "#542b3d",
    lecturers: "#3d5947", academic: "#294b65", world: "#244c38",
    radio: "#394e6e", birthday: "#744357", study: "#604633",
    letters: "#633341", suggestion: "#245e55", eilien: "#f7e6ee"
  };
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta && browserColors[page]) themeMeta.setAttribute("content", browserColors[page]);

  if (document.querySelector(".christmas-atmosphere")) return;
  const atmosphere = document.createElement("div");
  atmosphere.className = "christmas-atmosphere";
  atmosphere.setAttribute("aria-hidden", "true");
  atmosphere.innerHTML = [
    '<div class="christmas-lights"></div>',
    '<div class="christmas-snow-layer christmas-snow-layer--far"></div>',
    '<div class="christmas-snow-layer christmas-snow-layer--near"></div>',
    '<span class="christmas-star christmas-star--left">✧</span>',
    '<span class="christmas-star christmas-star--right">✦</span>'
  ].join("");
  body.appendChild(atmosphere);
})();