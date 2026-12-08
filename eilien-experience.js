(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const giftCheckStep = $("giftCheckStep");
  const giftGame = $("giftGame");
  const giftHeldYesButton = $("giftHeldYesButton");
  const giftHeldNoButton = $("giftHeldNoButton");
  const giftCheckFeedback = $("giftCheckFeedback");

  const bagQuiz = $("bagQuiz");
  const plushQuiz = $("plushQuiz");
  const letterUnlockStep = $("letterUnlockStep");
  const bagCollectionCard = $("bagCollectionCard");
  const plushCollectionCard = $("plushCollectionCard");
  const letterCollectionCard = $("letterCollectionCard");

  const collectionProgressCount = $("collectionProgressCount");
  const collectionProgressFill = $("collectionProgressFill");
  const bagCollectionStatus = $("bagCollectionStatus");
  const plushCollectionStatus = $("plushCollectionStatus");
  const letterCollectionStatus = $("letterCollectionStatus");

  const bagQuizFeedback = $("bagQuizFeedback");
  const plushQuizFeedback = $("plushQuizFeedback");
  const bagNextButton = $("bagNextButton");
  const giftUnlockSummary = $("giftUnlockSummary");
  const openLastGiftButton = $("openLastGiftButton");

  const openDigitalLetterButton = $("openDigitalLetterButton");
  const physicalLetterStep = $("physicalLetterStep");
  const physicalLetterDoneButton = $("physicalLetterDoneButton");

  const modal = $("letterModal");
  const closeButton = $("closeFullLetterButton");
  const letterDoneButton = $("letterDoneButton");
  const finalMascotStep = $("finalMascotStep");
  const finalReturnButton = $("finalReturnButton");

  let collectedCount = 0;
  let digitalLetterFinished = false;
  let finalStageShown = false;

  function scrollToElement(element) {
    if (!element) return;
    element.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "center"
    });
  }

  function updateProgress() {
    if (collectionProgressCount) {
      collectionProgressCount.textContent = collectedCount + " / 3 COLLECTED";
    }
    if (collectionProgressFill) {
      collectionProgressFill.style.width = (collectedCount / 3 * 100) + "%";
    }
  }

  function collectGift(card, status, label) {
    if (!card || card.classList.contains("is-collected")) return;
    card.classList.remove("is-locked");
    card.classList.add("is-unlocked", "is-collected");
    card.setAttribute("aria-label", label + ", berhasil dimasukkan ke koleksi");
    if (status) status.textContent = "ADDED TO YOUR COLLECTION ✓";
    collectedCount = Math.min(3, collectedCount + 1);
    updateProgress();
  }

  function unlockGift(card, status, label) {
    if (!card) return;
    card.classList.remove("is-locked");
    card.classList.add("is-unlocked");
    card.setAttribute("aria-label", label + ", sudah terbuka");
    if (status) status.textContent = "READY TO OPEN";
  }

  function setFeedback(element, message, kind) {
    if (!element) return;
    element.textContent = message;
    element.classList.remove("is-success", "is-error");
    if (kind) element.classList.add(kind === "success" ? "is-success" : "is-error");
  }

  function lockAnswerButtons(container, selectedButton) {
    container?.querySelectorAll(".gift-answer-button").forEach(button => {
      button.disabled = true;
      if (button === selectedButton) button.classList.add("is-correct");
    });
  }

  giftHeldYesButton?.addEventListener("click", () => {
    giftCheckStep.hidden = true;
    giftGame.hidden = false;
    scrollToElement(giftGame);
    window.setTimeout(() => scrollToElement(bagQuiz), reducedMotion ? 0 : 180);
  });

  giftHeldNoButton?.addEventListener("click", () => {
    if (giftCheckFeedback) {
      giftCheckFeedback.textContent = "Santaiii, aku tunggu di sini. Jangan sampai ada hadiah yang ketinggalan wkwkwk.";
    }
  });

  bagQuiz?.querySelectorAll(".gift-answer-button").forEach(button => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      if (button.dataset.answer === "pink") {
        setFeedback(bagQuizFeedback, "YASHHH, BENARRR! 🥳 Satu hadiah berhasil diamankan. Tas pink resmi masuk collection!", "success");
        lockAnswerButtons(bagQuiz, button);
        collectGift(bagCollectionCard, bagCollectionStatus, "Tas pink");
        bagNextButton.hidden = false;
      } else {
        setFeedback(bagQuizFeedback, "Eits, belum tepat! Coba lihat sekali lagi, Detektif Elin 😭", "error");
      }
    });
  });

  bagNextButton?.addEventListener("click", () => {
    bagQuiz.hidden = true;
    plushQuiz.hidden = false;
    scrollToElement(plushQuiz);
  });

  plushQuiz?.querySelectorAll(".gift-answer-button").forEach(button => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      if (button.dataset.answer === "black-white") {
        setFeedback(plushQuizFeedback, "BETULLLL! Si kecil berhasil masuk collection. Selamat datang, penghuni baru! 🧸", "success");
        lockAnswerButtons(plushQuiz, button);
        collectGift(plushCollectionCard, plushCollectionStatus, "Boneka gantung");
        giftUnlockSummary.hidden = false;
      } else {
        setFeedback(plushQuizFeedback, "Hampirrr! Coba perhatikan lagi dua warna yang paling kelihatan di bonekanya 👀", "error");
      }
    });
  });

  openLastGiftButton?.addEventListener("click", () => {
    giftUnlockSummary.hidden = true;
    unlockGift(letterCollectionCard, letterCollectionStatus, "Surat kecil");
    letterUnlockStep.hidden = false;
    scrollToElement(letterUnlockStep);
  });

  function openLetter() {
    if (!modal || digitalLetterFinished) return;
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
      openDigitalLetterButton?.focus({ preventScroll: true });
    }, 380);
  }

  openDigitalLetterButton?.addEventListener("click", openLetter);
  closeButton?.addEventListener("click", closeLetter);
  modal?.querySelector("[data-close-letter]")?.addEventListener("click", closeLetter);

  letterDoneButton?.addEventListener("click", () => {
    if (digitalLetterFinished) return;
    digitalLetterFinished = true;
    closeLetter();
    if (openDigitalLetterButton) {
      openDigitalLetterButton.disabled = true;
      openDigitalLetterButton.textContent = "Surat digital sudah dibaca ✓";
    }
    if (letterCollectionStatus) letterCollectionStatus.textContent = "NOW, READ THE PHYSICAL ONE!";
    window.setTimeout(() => {
      if (physicalLetterStep) {
        physicalLetterStep.hidden = false;
        scrollToElement(physicalLetterStep);
      }
    }, 420);
  });

  physicalLetterDoneButton?.addEventListener("click", () => {
    collectGift(letterCollectionCard, letterCollectionStatus, "Surat kecil");
    if (physicalLetterStep) physicalLetterStep.hidden = true;
    if (finalMascotStep && !finalStageShown) {
      finalStageShown = true;
      finalMascotStep.hidden = false;
      window.setTimeout(() => {
        scrollToElement(finalMascotStep);
        finalReturnButton?.focus({ preventScroll: true });
      }, 80);
    }
  });

  finalReturnButton?.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth"
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && modal && !modal.hidden) closeLetter();
  });

  updateProgress();
})();
