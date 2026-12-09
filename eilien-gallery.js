(() => {
  "use strict";

  const gallery = document.getElementById("memoryGallery");
  const footnote = document.getElementById("memoryFootnote");
  if (!gallery) return;

  const manifestUrl = new URL("assets/eilien/gallery.json", document.baseURI);

  function makePhotoCard(photo, index) {
    const declaredOrientation = ["portrait", "landscape"].includes(photo.orientation)
      ? photo.orientation
      : null;
    const figure = document.createElement("figure");
    figure.className = "memory-card" +
      (index % 3 === 1 ? " memory-card-offset" : "");

    const frame = document.createElement("div");
    frame.className = "memory-photo-frame";

    const image = document.createElement("img");
    image.className = "memory-photo";
    image.src = new URL("assets/eilien/" + encodeURIComponent(photo.file), document.baseURI).href;
    image.alt = photo.alt || "A scrapbook memory";
    image.loading = "lazy";
    image.decoding = "async";

    function setOrientation(orientation) {
      figure.classList.remove("memory-card-portrait", "memory-card-landscape");
      frame.classList.remove("memory-photo-frame-portrait", "memory-photo-frame-landscape");
      figure.classList.add("memory-card-" + orientation);
      frame.classList.add("memory-photo-frame-" + orientation);
    }

    setOrientation(declaredOrientation || "landscape");
    if (!declaredOrientation) {
      image.addEventListener("load", () => {
        if (image.naturalWidth && image.naturalHeight) {
          setOrientation(image.naturalHeight > image.naturalWidth ? "portrait" : "landscape");
        }
      }, { once: true });
    }

    frame.append(image);
    figure.dataset.memoryNumber = String(index + 1).padStart(2, "0");
    figure.classList.add(
      "memory-card-angle-" + ((index % 6) + 1),
      "memory-note-angle-" + ((index % 4) + 1)
    );

    if (index % 4 === 0) {
      figure.classList.add("memory-card-has-clip");
      const paperclip = document.createElement("span");
      paperclip.className = "memory-paperclip";
      paperclip.setAttribute("aria-hidden", "true");
      figure.append(paperclip);
    }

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
    const annotation = document.createElement("p");
    annotation.className = "memory-handwritten-note";
    annotation.textContent = annotationTexts[index % annotationTexts.length];

    const caption = document.createElement("figcaption");
    caption.className = "memory-scrap-caption";

    const memoryNumber = document.createElement("span");
    memoryNumber.textContent = "MEMORY " + String(index + 1).padStart(2, "0");

    const memoryNote = document.createElement("em");
    memoryNote.textContent = "kept close ✿";

    caption.append(memoryNumber, memoryNote);
    figure.append(frame, annotation, caption);
    return figure;
  }

  async function renderGallery() {
    try {
      const response = await fetch(manifestUrl, { cache: "no-store" });
      if (!response.ok) throw new Error("Gallery manifest returned " + response.status);
      const photos = await response.json();
      if (!Array.isArray(photos)) throw new Error("Gallery manifest must be an array.");

      const fragment = document.createDocumentFragment();
      photos.forEach((photo, index) => {
        if (!photo || typeof photo.file !== "string" || !photo.file.trim()) return;
        fragment.append(makePhotoCard(photo, index));
      });

      gallery.replaceChildren(fragment);
      if (footnote) {
        const total = gallery.children.length;
        footnote.textContent = total
          ? total + (total === 1 ? " little memory, saved in one place" : " little memories, saved in one place")
          : "the scrapbook is waiting for its first little memory";
      }
    } catch (error) {
      console.error("Eilien photo gallery could not be loaded:", error);
      gallery.innerHTML = '<p class="memory-loading">The photos are taking a little break. Please refresh this page.</p>';
      if (footnote) footnote.textContent = "a little scrapbook shelf";
    }
  }

  renderGallery();

  // Scrapbook decorations can be dragged around the open book with mouse or touch.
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
