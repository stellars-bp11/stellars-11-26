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

  // Tiny scrapbook stickers pop and leave a little handwritten reaction when tapped.
  const stickerReaction = document.getElementById("memoryStickerReaction");
  let stickerReactionTimer = null;
  document.querySelectorAll(".memory-sticker").forEach(sticker => {
    sticker.addEventListener("click", () => {
      sticker.classList.remove("is-popped");
      void sticker.offsetWidth;
      sticker.classList.add("is-popped");

      if (stickerReaction) {
        stickerReaction.textContent = sticker.dataset.reaction || "A little sticker for this page. ✿";
        stickerReaction.hidden = false;
      }

      if (stickerReactionTimer !== null) window.clearTimeout(stickerReactionTimer);
      stickerReactionTimer = window.setTimeout(() => {
        if (stickerReaction) stickerReaction.hidden = true;
        sticker.classList.remove("is-popped");
        stickerReactionTimer = null;
      }, 2300);
    });
  });
})();
