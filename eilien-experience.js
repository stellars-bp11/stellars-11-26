(() => {
  "use strict";

  const giftStep = document.getElementById("giftStep");
  const giftButton = document.getElementById("giftOpenButton");
  const giftTextButton = document.getElementById("giftOpenTextButton");
  const giftReveal = document.getElementById("giftReveal");
  const giftHint = document.getElementById("giftHint");
  const continueButton = document.getElementById("continueToLetterButton");
  const letterStep = document.getElementById("letterStep");
  const holdLetterButton = document.getElementById("holdLetterButton");
  const letterArrangement = document.getElementById("letterArrangement");
  const holdLetterHint = document.getElementById("holdLetterHint");
  const letterHeldStep = document.getElementById("letterHeldStep");
  const pickupCaption = document.querySelector(".letter-pickup-caption");
  const openLetterButton = document.getElementById("openFullLetterButton");
  let letterPickedUp = false;
  const modal = document.getElementById("letterModal");
  const dialog = modal?.querySelector(".letter-modal-dialog");
  const closeButton = document.getElementById("closeFullLetterButton");
  const letterDoneButton = document.getElementById("letterDoneButton");
  const finalMascotStep = document.getElementById("finalMascotStep");
  const finalReturnButton = document.getElementById("finalReturnButton");
  let finalStageShown = false;
  let giftOpened = false;

  function openGift() {
    if (giftOpened || !giftStep || !giftButton || !giftReveal) return;
    giftOpened = true;
    giftButton.classList.add("is-open");
    giftButton.setAttribute("aria-expanded", "true");
    giftButton.disabled = true;
    if (giftHint) giftHint.textContent = "A little surprise, picked just for you…";
    if (giftTextButton) giftTextButton.hidden = true;

    window.setTimeout(() => {
      giftStep.hidden = true;
      giftReveal.hidden = false;
      giftReveal.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center"
      });
    }, 620);
  }

  giftButton?.addEventListener("click", openGift);
  giftTextButton?.addEventListener("click", openGift);

  continueButton?.addEventListener("click", () => {
    if (!letterStep || !giftReveal) return;
    giftReveal.hidden = true;
    letterStep.hidden = false;
    letterStep.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "center"
    });
  });

  holdLetterButton?.addEventListener("click", () => {
    if (letterPickedUp || !letterArrangement || !letterHeldStep) return;
    letterPickedUp = true;
    letterArrangement.classList.add("is-held");
    holdLetterButton.disabled = true;
    holdLetterButton.setAttribute("aria-label", "Surat sudah dipegang");
    if (holdLetterHint) holdLetterHint.textContent = "Nah, suratnya sudah kamu pegang!";
    if (pickupCaption) pickupCaption.classList.add("is-hidden");

    window.setTimeout(() => {
      letterHeldStep.hidden = false;
      letterHeldStep.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center"
      });
    }, 680);
  });

  function openLetter() {
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add("letter-modal-open");
    requestAnimationFrame(() => {
      modal.classList.add("is-open");
      closeButton?.focus();
    });
  }

  function closeLetter() {
    if (!modal || modal.hidden) return;
    modal.classList.remove("is-open");
    document.body.classList.remove("letter-modal-open");
    window.setTimeout(() => {
      modal.hidden = true;
      if (finalMascotStep && !finalStageShown) {
        finalStageShown = true;
        finalMascotStep.hidden = false;
        window.setTimeout(() => {
          finalMascotStep.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "center"
          });
          finalReturnButton?.focus({ preventScroll: true });
        }, 80);
      } else {
        openLetterButton?.focus();
      }
    }, 380);
  }

  letterDoneButton?.addEventListener("click", closeLetter);
  openLetterButton?.addEventListener("click", openLetter);
  closeButton?.addEventListener("click", closeLetter);
  modal?.querySelector("[data-close-letter]")?.addEventListener("click", closeLetter);
  finalReturnButton?.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && modal && !modal.hidden) closeLetter();
  });
})();
