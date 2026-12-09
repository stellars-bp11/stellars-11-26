(() => {
  "use strict";

  const gallery = document.getElementById("memoryGallery");
  const footnote = document.getElementById("memoryFootnote");
  const bookSpread = document.getElementById("memoryBookSpread");
  const leftPage = document.getElementById("memoryPageLeft");
  const rightPage = document.getElementById("memoryPageRight");
  const leftContent = document.getElementById("memoryPageLeftContent");
  const rightContent = document.getElementById("memoryPageRightContent");
  const previousButton = document.getElementById("memoryPreviousButton");
  const nextButton = document.getElementById("memoryNextButton");
  const pageCounter = document.getElementById("memoryPageCounter");
  if (!gallery || !leftPage || !rightPage || !leftContent || !rightContent) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const manifestUrl = new URL("assets/eilien/gallery.json", document.baseURI);
  const annotationTexts = [
    "little sunshine ✧",
    "one sweet moment ♡",
    "a day to keep",
    "tiny happiness",
    "look at this ✿",
    "for the memory box",
    "this made me smile",
    "a lovely little detail"
  ];

  let photos = [];
  let currentIndex = 0;
  let isTurning = false;

  function buildPhotoPage(photo, index, side) {
    const page = document.createElement("div");
    page.className = "memory-page-paper memory-paper-" + side;

    const pageHeading = document.createElement("div");
    pageHeading.className = "memory-page-heading";
    const pageLabel = document.createElement("span");
    pageLabel.textContent = "A LITTLE MEMORY";
    const pageFlower = document.createElement("span");
    pageFlower.textContent = side === "left" ? "✿" : "✧";
    pageFlower.setAttribute("aria-hidden", "true");
    pageHeading.append(pageLabel, pageFlower);

    const frame = document.createElement("div");
    frame.className = "memory-book-photo-frame";
    frame.classList.add(index % 3 === 1 ? "is-portrait" : "is-landscape");

    const image = document.createElement("img");
    image.className = "memory-book-photo";
    image.src = new URL("assets/eilien/" + encodeURIComponent(photo.file), document.baseURI).href;
    image.alt = photo.alt || "A scrapbook memory " + (index + 1);
    image.loading = "eager";
    image.decoding = "async";

    function fitPhoto() {
      if (!image.naturalWidth || !image.naturalHeight) return;
      frame.classList.toggle("is-portrait", image.naturalHeight > image.naturalWidth);
      frame.classList.toggle("is-landscape", image.naturalWidth >= image.naturalHeight);
    }
    image.addEventListener("load", fitPhoto, { once: true });
    if (image.complete) fitPhoto();
    frame.append(image);

    const annotation = document.createElement("p");
    annotation.className = "memory-page-handwriting";
    annotation.textContent = annotationTexts[index % annotationTexts.length];

    const pageFooter = document.createElement("div");
    pageFooter.className = "memory-page-bottomline";
    const number = document.createElement("span");
    number.textContent = "NO. " + String(index + 1).padStart(2, "0");
    const note = document.createElement("em");
    note.textContent = "kept close ♡";
    pageFooter.append(number, note);

    page.append(pageHeading, frame, annotation, pageFooter);
    return page;
  }

  function updatePageControls() {
    const total = photos.length;
    const first = total ? currentIndex + 1 : 0;
    const last = Math.min(currentIndex + 2, total);
    if (pageCounter) {
      pageCounter.textContent = total
        ? "MEMORIES " + String(first).padStart(2, "0") + "–" + String(last).padStart(2, "0") + " OF " + String(total).padStart(2, "0")
        : "NO MEMORIES YET";
    }
    if (previousButton) previousButton.disabled = isTurning || currentIndex <= 0;
    if (nextButton) nextButton.disabled = isTurning || currentIndex + 2 >= total;
  }

  function renderSpread() {
    leftContent.replaceChildren();
    rightContent.replaceChildren();

    if (photos[currentIndex]) {
      leftContent.append(buildPhotoPage(photos[currentIndex], currentIndex, "left"));
    } else {
      leftContent.innerHTML = '<div class="memory-book-empty">✿<span>A little space for a memory.</span></div>';
    }

    if (photos[currentIndex + 1]) {
      rightContent.append(buildPhotoPage(photos[currentIndex + 1], currentIndex + 1, "right"));
    } else {
      rightContent.innerHTML = '<div class="memory-book-empty">✧<span>More lovely moments soon.</span></div>';
    }

    updatePageControls();
  }

  function turnPage(direction) {
    if (isTurning || !photos.length) return;
    const nextIndex = direction === "next" ? currentIndex + 2 : currentIndex - 2;
    if (nextIndex < 0 || nextIndex >= photos.length) return;

    isTurning = true;
    updatePageControls();

    const turningPage = direction === "next" ? rightPage : leftPage;
    turningPage.classList.add(direction === "next" ? "is-turning-next" : "is-turning-prev");

    window.setTimeout(() => {
      currentIndex = nextIndex;
      turningPage.classList.add("is-resetting");
      renderSpread();
      void turningPage.offsetWidth;
      turningPage.classList.remove("is-turning-next", "is-turning-prev");
      void turningPage.offsetWidth;
      turningPage.classList.remove("is-resetting");
      isTurning = false;
      updatePageControls();
    }, reducedMotion ? 0 : 720);
  }

  previousButton?.addEventListener("click", () => turnPage("previous"));
  nextButton?.addEventListener("click", () => turnPage("next"));

  bookSpread?.addEventListener("keydown", event => {
    if (event.target.closest("button")) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      turnPage("next");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      turnPage("previous");
    }
  });

  // Swipe across the open book to turn a spread. Sticker drags are handled separately.
  let swipeStartX = null;
  bookSpread?.addEventListener("pointerdown", event => {
    if (event.target.closest(".memory-draggable,button")) return;
    swipeStartX = event.clientX;
  });
  bookSpread?.addEventListener("pointerup", event => {
    if (swipeStartX === null) return;
    const distance = event.clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(distance) > 55) turnPage(distance < 0 ? "next" : "previous");
  });
  bookSpread?.addEventListener("pointercancel", () => { swipeStartX = null; });

  async function loadPhotos() {
    try {
      const response = await fetch(manifestUrl, { cache: "no-store" });
      if (!response.ok) throw new Error("Gallery manifest returned " + response.status);
      const manifest = await response.json();
      if (!Array.isArray(manifest)) throw new Error("Gallery manifest must be an array.");
      photos = manifest.filter(photo => photo && typeof photo.file === "string" && photo.file.trim());

      if (footnote) {
        footnote.textContent = photos.length
          ? photos.length + (photos.length === 1 ? " little memory, saved in this book" : " little memories, saved in this book")
          : "the scrapbook is waiting for its first little memory";
      }
      renderSpread();
    } catch (error) {
      console.error("Eilien photo book could not be loaded:", error);
      leftContent.innerHTML = '<p class="memory-loading">The photos are taking a little break. Please refresh this page.</p>';
      rightContent.replaceChildren();
      if (footnote) footnote.textContent = "a little scrapbook book";
      updatePageControls();
    }
  }

  loadPhotos();

  // Scrapbook decorations can be dragged around the two-page book with mouse or touch.
  const stickerSheet = document.getElementById("memoryStickerSheet");
  const stickerReaction = document.getElementById("memoryStickerReaction");
  const stickerReset = document.getElementById("memoryStickerReset");
  let stickerReactionTimer = null;

  function showStickerReaction(sticker) {
    if (!stickerReaction) return;
    stickerReaction.textContent = sticker.dataset.reaction || "A little sticker for this page. ✿";
    stickerReaction.hidden = false;
    if (stickerReactionTimer !== null) window.clearTimeout(stickerReactionTimer);
    stickerReactionTimer = window.setTimeout(() => {
      stickerReaction.hidden = true;
      stickerReactionTimer = null;
    }, 2300);
  }

  document.querySelectorAll(".memory-sticker").forEach(sticker => {
    sticker.addEventListener("click", () => {
      if (sticker.dataset.dragged === "true") {
        delete sticker.dataset.dragged;
        return;
      }
      sticker.classList.remove("is-popped");
      void sticker.offsetWidth;
      sticker.classList.add("is-popped");
      showStickerReaction(sticker);
    });
  });

  const draggableDecorations = Array.from(document.querySelectorAll(".memory-draggable"));
  draggableDecorations.forEach(item => {
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let moved = false;

    item.addEventListener("pointerdown", event => {
      if (!stickerSheet || (event.pointerType === "mouse" && event.button !== 0)) return;
      const itemRect = item.getBoundingClientRect();
      const sheetRect = stickerSheet.getBoundingClientRect();
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startLeft = itemRect.left - sheetRect.left;
      startTop = itemRect.top - sheetRect.top;
      moved = false;
      item.style.left = startLeft + "px";
      item.style.top = startTop + "px";
      item.style.right = "auto";
      item.style.bottom = "auto";
      item.classList.add("is-dragging");
      item.setPointerCapture(pointerId);
    });

    item.addEventListener("pointermove", event => {
      if (pointerId !== event.pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
      const maxLeft = Math.max(0, stickerSheet.clientWidth - item.offsetWidth);
      const maxTop = Math.max(0, stickerSheet.clientHeight - item.offsetHeight);
      item.style.left = Math.min(maxLeft, Math.max(0, startLeft + dx)) + "px";
      item.style.top = Math.min(maxTop, Math.max(0, startTop + dy)) + "px";
      if (moved) event.preventDefault();
    });

    function finishDrag(event) {
      if (pointerId !== event.pointerId) return;
      if (moved) item.dataset.dragged = "true";
      item.classList.remove("is-dragging");
      pointerId = null;
      moved = false;
    }
    item.addEventListener("pointerup", finishDrag);
    item.addEventListener("pointercancel", finishDrag);
    item.addEventListener("lostpointercapture", event => {
      if (pointerId === event.pointerId) {
        pointerId = null;
        item.classList.remove("is-dragging");
      }
    });
  });

  stickerReset?.addEventListener("click", () => {
    draggableDecorations.forEach(item => {
      ["left","top","right","bottom"].forEach(property => item.style.removeProperty(property));
      item.classList.remove("is-dragging","is-popped");
      delete item.dataset.dragged;
    });
    if (stickerReaction) stickerReaction.hidden = true;
    if (stickerReactionTimer !== null) window.clearTimeout(stickerReactionTimer);
    stickerReactionTimer = null;
    stickerReset.classList.remove("is-reset-pop");
    void stickerReset.offsetWidth;
    stickerReset.classList.add("is-reset-pop");
    window.setTimeout(() => stickerReset.classList.remove("is-reset-pop"), 500);
  });
})();