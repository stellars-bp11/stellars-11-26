(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const giftCheckStep = $("giftCheckStep");
  const giftUnboxingStep = $("giftUnboxingStep");
  const giftGame = $("giftGame");
  const giftHeldYesButton = $("giftHeldYesButton");
  const giftBoxArt = $("giftBoxArt");
  const giftUntieButton = $("giftUntieButton");
  const giftOpenBoxButton = $("giftOpenBoxButton");
  const giftUnboxingStatus = $("giftUnboxingStatus");
  const giftHeldNoButton = $("giftHeldNoButton");
  const giftCheckFeedback = $("giftCheckFeedback");

  const birthdayChallengeStep = $("birthdayChallengeStep");
  const challengeQuestionPanels = Array.from(birthdayChallengeStep?.querySelectorAll(".challenge-question") || []);
  const challengeProgressLabel = $("challengeProgressLabel");
  const challengeProgressFill = $("challengeProgressFill");
  const challengeFeedback = $("challengeFeedback");
  const challengeNextButton = $("challengeNextButton");
  let currentChallengeIndex = 0;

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
  const makeWishScene = $("makeWishScene");
  const wishBlowButton = $("wishBlowButton");
  const wishContinueButton = $("wishContinueButton");
  const wishFlame = $("wishFlame");
  const wishInstruction = $("wishInstruction");
  const wishAfterMessage = $("wishAfterMessage");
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
    if (collectionProgressCount) {
      collectionProgressCount.classList.remove("is-count-pop");
      void collectionProgressCount.offsetWidth;
      collectionProgressCount.classList.add("is-count-pop");
      window.setTimeout(() => collectionProgressCount.classList.remove("is-count-pop"), 520);
    }
  }

  function burstParticles(target, amount = 18) {
    if (reducedMotion || !target) return;
    const rect = target.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const palette = ["#e66da9", "#b16bc0", "#f4a9c9", "#9b78c5", "#ffd4e7", "#ffffff"];

    for (let i = 0; i < amount; i++) {
      const particle = document.createElement("span");
      const angle = Math.PI * 2 * i / amount + (Math.random() - .5) * .28;
      const distance = 42 + Math.random() * 82;
      particle.className = "celebration-particle";
      particle.style.left = originX + "px";
      particle.style.top = originY + "px";
      particle.style.setProperty("--dx", Math.cos(angle) * distance + "px");
      particle.style.setProperty("--dy", Math.sin(angle) * distance - 18 + "px");
      particle.style.setProperty("--spin", (Math.random() * 520 - 260) + "deg");
      particle.style.setProperty("--confetti-color", palette[i % palette.length]);
      particle.style.setProperty("--delay", Math.random() * 110 + "ms");
      document.body.append(particle);
      window.setTimeout(() => particle.remove(), 1250);
    }
  }

  function addTapSparkles(control) {
    if (reducedMotion || !control) return;
    const rect = control.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    [["✦",-17,-12],["✧",17,-9],["✳",0,17]].forEach(([symbol, dx, dy], index) => {
      const sparkle = document.createElement("span");
      sparkle.className = "tap-sparkle";
      sparkle.textContent = symbol;
      sparkle.style.left = x + "px";
      sparkle.style.top = y + "px";
      sparkle.style.setProperty("--sparkle-x", dx + "px");
      sparkle.style.setProperty("--sparkle-y", dy + "px");
      sparkle.style.setProperty("--sparkle-delay", index * 35 + "ms");
      document.body.append(sparkle);
      window.setTimeout(() => sparkle.remove(), 780);
    });
  }

  function wiggle(element) {
    if (!element) return;
    element.classList.remove("is-wiggle");
    void element.offsetWidth;
    element.classList.add("is-wiggle");
    window.setTimeout(() => element.classList.remove("is-wiggle"), 520);
  }

  function showPanel(from, to) {
    if (from) {
      from.classList.add("is-leaving");
      window.setTimeout(() => {
        from.hidden = true;
        from.classList.remove("is-leaving");
      }, reducedMotion ? 0 : 190);
    }
    if (to) {
      window.setTimeout(() => {
        to.hidden = false;
        to.classList.add("is-entering");
        scrollToElement(to);
        window.setTimeout(() => to.classList.remove("is-entering"), 760);
      }, reducedMotion ? 0 : 150);
    }
  }

  function collectGift(card, status, label) {
    if (!card || card.classList.contains("is-collected")) return;
    card.classList.remove("is-locked");
    card.classList.add("is-unlocked", "is-collected", "is-revealing");
    card.setAttribute("aria-label", label + ", berhasil dimasukkan ke koleksi");
    if (status) status.textContent = "ADDED TO YOUR COLLECTION ✓";
    collectedCount = Math.min(3, collectedCount + 1);
    updateProgress();
    burstParticles(card, 22);
    window.setTimeout(() => card.classList.remove("is-revealing"), 850);
  }

  function unlockGift(card, status, label) {
    if (!card) return;
    card.classList.remove("is-locked");
    card.classList.add("is-unlocked", "is-revealing");
    card.setAttribute("aria-label", label + ", sudah terbuka");
    if (status) status.textContent = "READY TO OPEN";
    burstParticles(card, 14);
    window.setTimeout(() => card.classList.remove("is-revealing"), 850);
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

  function updateChallengeProgress() {
    const total = challengeQuestionPanels.length || 3;
    const current = currentChallengeIndex + 1;
    if (challengeProgressLabel) {
      challengeProgressLabel.textContent = `QUESTION ${String(current).padStart(2, "0")} OF ${total}`;
    }
    if (challengeProgressFill) challengeProgressFill.style.width = `${(current / total) * 100}%`;
    const progress = birthdayChallengeStep?.querySelector(".challenge-progress-track");
    if (progress) progress.setAttribute("aria-valuenow", String(current));
  }

  function answerChallenge(button, message) {
    const currentPanel = challengeQuestionPanels[currentChallengeIndex];
    if (!currentPanel || !challengeNextButton || !challengeFeedback || !button || button.disabled) return;
    currentPanel.querySelectorAll(".challenge-option").forEach(option => {
      option.disabled = true;
      if (option === button) option.classList.add("is-selected");
    });
    challengeFeedback.textContent = message;
    challengeNextButton.hidden = false;
    challengeNextButton.innerHTML = currentChallengeIndex === challengeQuestionPanels.length - 1
      ? 'Let’s open your gifts <span>→</span>'
      : 'Next question <span>→</span>';
    challengeNextButton.classList.add("is-entering");
    window.setTimeout(() => challengeNextButton.classList.remove("is-entering"), 650);
    burstParticles(button, 12);
  }

  birthdayChallengeStep?.querySelectorAll("[data-rating]").forEach(button => {
    button.addEventListener("click", () => {
      const rating = Number(button.dataset.rating);
      const currentPanel = challengeQuestionPanels[currentChallengeIndex];
      const message = rating < 10
        ? currentPanel?.dataset.lowMessage || "Hmm... jawaban ini perlu direvisi deh. Kamu itu 10/10, no debate. 💗"
        : currentPanel?.dataset.highMessage || "Nah, itu baru jawaban yang benar. 10/10 confirmed! ✨";
      answerChallenge(button, message);
    });
  });

  birthdayChallengeStep?.querySelectorAll("[data-response]").forEach(button => {
    button.addEventListener("click", () => answerChallenge(button, button.dataset.response || "Noted! ✿"));
  });

  challengeNextButton?.addEventListener("click", () => {
    if (!birthdayChallengeStep || !challengeQuestionPanels.length) return;
    if (currentChallengeIndex < challengeQuestionPanels.length - 1) {
      challengeQuestionPanels[currentChallengeIndex].hidden = true;
      currentChallengeIndex += 1;
      challengeQuestionPanels[currentChallengeIndex].hidden = false;
      challengeFeedback.textContent = "";
      challengeNextButton.hidden = true;
      updateChallengeProgress();
      scrollToElement(birthdayChallengeStep);
      challengeQuestionPanels[currentChallengeIndex].querySelector("button")?.focus({ preventScroll: true });
      return;
    }

    challengeNextButton.disabled = true;
    birthdayChallengeStep.classList.add("is-leaving");
    window.setTimeout(() => {
      birthdayChallengeStep.hidden = true;
      birthdayChallengeStep.classList.remove("is-leaving");
      if (giftCheckStep) {
        giftCheckStep.hidden = false;
        giftCheckStep.classList.add("is-entering");
        scrollToElement(giftCheckStep);
        giftHeldYesButton?.focus({ preventScroll: true });
        window.setTimeout(() => giftCheckStep.classList.remove("is-entering"), reducedMotion ? 0 : 700);
      }
    }, reducedMotion ? 0 : 220);
  });

  updateChallengeProgress();

  giftHeldYesButton?.addEventListener("click", () => {
    giftHeldYesButton.disabled = true;
    giftCheckStep.classList.add("is-leaving");
    burstParticles(giftHeldYesButton, 16);
    window.setTimeout(() => {
      giftCheckStep.hidden = true;
      if (giftUnboxingStep) {
        giftUnboxingStep.hidden = false;
        giftUnboxingStep.classList.add("is-entering");
        scrollToElement(giftUnboxingStep);
        giftUntieButton?.focus({ preventScroll: true });
        window.setTimeout(() => giftUnboxingStep.classList.remove("is-entering"), reducedMotion ? 0 : 700);
      }
    }, reducedMotion ? 0 : 180);
  });

  giftUntieButton?.addEventListener("click", () => {
    if (giftUntieButton.disabled) return;
    giftUntieButton.disabled = true;
    giftBoxArt?.classList.add("is-untied");
    if (giftUnboxingStatus) giftUnboxingStatus.textContent = "The ribbon is off! Now for the little surprise inside... 🎀";
    burstParticles(giftBoxArt, 18);
    window.setTimeout(() => {
      if (giftOpenBoxButton) {
        giftOpenBoxButton.hidden = false;
        giftOpenBoxButton.classList.add("is-entering");
        giftOpenBoxButton.focus({ preventScroll: true });
        window.setTimeout(() => giftOpenBoxButton.classList.remove("is-entering"), reducedMotion ? 0 : 650);
      }
    }, reducedMotion ? 0 : 650);
  });

  giftOpenBoxButton?.addEventListener("click", () => {
    if (giftOpenBoxButton.disabled) return;
    giftOpenBoxButton.disabled = true;
    giftBoxArt?.classList.add("is-open");
    if (giftUnboxingStatus) giftUnboxingStatus.textContent = "THERE THEY ARE! Three little surprises, just for you. ✨";
    burstParticles(giftBoxArt, 34);
    window.setTimeout(() => {
      if (giftUnboxingStep) {
        giftUnboxingStep.classList.add("is-leaving");
      }
      window.setTimeout(() => {
        if (giftUnboxingStep) {
          giftUnboxingStep.hidden = true;
          giftUnboxingStep.classList.remove("is-leaving");
        }
        if (giftGame) {
          giftGame.hidden = false;
          giftGame.classList.add("is-entering");
          scrollToElement(giftGame);
          window.setTimeout(() => {
            giftGame.classList.remove("is-entering");
            scrollToElement(bagQuiz);
            bagQuiz?.querySelector("button")?.focus({ preventScroll: true });
          }, reducedMotion ? 0 : 260);
        }
      }, reducedMotion ? 0 : 190);
    }, reducedMotion ? 0 : 1250);
  });

  giftHeldNoButton?.addEventListener("click", () => {
    if (giftCheckFeedback) {
      giftCheckFeedback.textContent = "Santaiii, aku tunggu di sini. Jangan sampai ada hadiah yang ketinggalan wkwkwk.";
    }
    wiggle(giftHeldNoButton);
  });

  bagQuiz?.querySelectorAll(".gift-answer-button").forEach(button => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      if (button.dataset.answer === "pink") {
        setFeedback(bagQuizFeedback, "YASHHH, BENARRR! 🥳 Satu hadiah berhasil diamankan. Tas pink resmi masuk collection!", "success");
        lockAnswerButtons(bagQuiz, button);
        collectGift(bagCollectionCard, bagCollectionStatus, "Tas pink");
        bagNextButton.hidden = false;
        bagNextButton.classList.add("is-entering");
        window.setTimeout(() => bagNextButton.classList.remove("is-entering"), 700);
      } else {
        setFeedback(bagQuizFeedback, "Eits, belum tepat! Coba lihat sekali lagi, Detektif Elin 😭", "error");
        wiggle(button);
      }
    });
  });

  bagNextButton?.addEventListener("click", () => {
    showPanel(bagQuiz, plushQuiz);
  });

  plushQuiz?.querySelectorAll(".gift-answer-button").forEach(button => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      if (button.dataset.answer === "black-white") {
        setFeedback(plushQuizFeedback, "BETULLLL! Si kecil berhasil masuk collection. Selamat datang, penghuni baru! 🧸", "success");
        lockAnswerButtons(plushQuiz, button);
        collectGift(plushCollectionCard, plushCollectionStatus, "Boneka gantung");
        giftUnlockSummary.hidden = false;
        giftUnlockSummary.classList.add("is-entering");
        window.setTimeout(() => giftUnlockSummary.classList.remove("is-entering"), 700);
      } else {
        setFeedback(plushQuizFeedback, "Hampirrr! Coba perhatikan lagi dua warna yang paling kelihatan di bonekanya 👀", "error");
        wiggle(button);
      }
    });
  });

  openLastGiftButton?.addEventListener("click", () => {
    unlockGift(letterCollectionCard, letterCollectionStatus, "Surat kecil");
    showPanel(plushQuiz, letterUnlockStep);
  });

  function openLetter() {
    if (!modal || digitalLetterFinished) return;
    changeAmbientTrack("apartment");
    modal.hidden = false;
    document.body.classList.add("letter-modal-open");
    burstParticles(openDigitalLetterButton, 16);
    requestAnimationFrame(() => {
      modal.classList.add("is-open");
      closeButton?.focus();
    });
    // Start the typewriter when the digital letter is opened; otherwise
    // its finish button stays disabled forever.
    startLetterTyping();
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
        physicalLetterStep.classList.add("is-entering");
        scrollToElement(physicalLetterStep);
        window.setTimeout(() => physicalLetterStep.classList.remove("is-entering"), 760);
      }
    }, 420);
  });

  physicalLetterDoneButton?.addEventListener("click", () => {
    collectGift(letterCollectionCard, letterCollectionStatus, "Surat kecil");
    burstParticles(physicalLetterDoneButton, 30);
    if (physicalLetterStep) {
      physicalLetterStep.classList.add("is-leaving");
      window.setTimeout(() => {
        physicalLetterStep.hidden = true;
        physicalLetterStep.classList.remove("is-leaving");
      }, reducedMotion ? 0 : 200);
    }
    if (makeWishScene && !finalStageShown) {
      makeWishScene.hidden = false;
      makeWishScene.classList.add("is-entering");
      scrollToElement(makeWishScene);
      burstParticles(makeWishScene, 22);
      window.setTimeout(() => makeWishScene.classList.remove("is-entering"), reducedMotion ? 0 : 850);
      wishBlowButton?.focus({ preventScroll: true });
    }
  });

  wishBlowButton?.addEventListener("click", () => {
    if (wishBlowButton.disabled) return;
    wishBlowButton.disabled = true;
    wishBlowButton.classList.add("is-blown");
    if (wishFlame) wishFlame.classList.add("is-extinguished");
    if (wishInstruction) wishInstruction.textContent = "A little wish, sent out into the universe…";
    window.setTimeout(() => {
      if (wishAfterMessage) wishAfterMessage.hidden = false;
      if (wishContinueButton) wishContinueButton.hidden = false;
      burstParticles(makeWishScene, 38);
      wishContinueButton?.focus({ preventScroll: true });
    }, reducedMotion ? 0 : 900);
  });

  wishContinueButton?.addEventListener("click", () => {
    if (!finalMascotStep || finalStageShown) return;
    finalStageShown = true;
    makeWishScene?.classList.add("is-leaving");
    window.setTimeout(() => {
      if (makeWishScene) {
        makeWishScene.hidden = true;
        makeWishScene.classList.remove("is-leaving");
      }
      finalMascotStep.hidden = false;
      finalMascotStep.classList.add("is-entering");
      scrollToElement(finalMascotStep);
      burstParticles(finalMascotStep, 26);
      window.setTimeout(() => {
        finalMascotStep.classList.remove("is-entering");
        finalReturnButton?.focus({ preventScroll: true });
      }, reducedMotion ? 0 : 850);
    }, reducedMotion ? 0 : 220);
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

  document.addEventListener("click", event => {
    const control = event.target.closest("button, a.note-button");
    if (!control || control.disabled || control.id === "easterEggTrigger") return;
    addTapSparkles(control);
  }, true);

  const easterEggTrigger = $("easterEggTrigger");
  const easterEggToast = $("easterEggToast");
  let easterEggTaps = 0;
  let easterEggFound = false;
  let easterEggResetTimer = null;
  let easterEggToastTimer = null;

  easterEggTrigger?.addEventListener("click", () => {
    if (easterEggFound) return;
    easterEggTaps += 1;
    easterEggTrigger.classList.add("is-hunting");
    window.setTimeout(() => easterEggTrigger.classList.remove("is-hunting"), 420);
    if (easterEggResetTimer !== null) window.clearTimeout(easterEggResetTimer);
    easterEggResetTimer = window.setTimeout(() => { easterEggTaps = 0; }, 2200);

    if (easterEggTaps >= 5) {
      easterEggFound = true;
      if (easterEggToast) {
        easterEggToast.hidden = false;
        easterEggToast.classList.add("is-visible");
        burstParticles(easterEggTrigger, 24);
        easterEggToastTimer = window.setTimeout(() => {
          easterEggToast.classList.remove("is-visible");
          window.setTimeout(() => { easterEggToast.hidden = true; }, 300);
        }, 4200);
      }
      easterEggTrigger.setAttribute("aria-label", "Easter Egg ditemukan");
    }
  });


  // NIKI soundtrack: Anaheim → The Apartment We Won't Share → Before.
  // Browsers require a user gesture before sound can autoplay.
  let changeAmbientTrack = () => {};

  function setupAmbientPlayer() {
    const dock = $("ambientPlayer");
    const toggle = $("ambientToggleButton");
    const toggleIcon = $("ambientToggleIcon");
    const status = $("ambientPlayerStatus");
    const volume = $("ambientVolume");
    const volumeValue = $("ambientVolumeValue");
    const frame = $("birthdayMusicFrame");
    if (!dock || !toggle || !volume || !frame) return;

    const tracks = {
      anaheim: { title: "Anaheim", videoId: "XAJyKHFe0ME" },
      apartment: { title: "The Apartment We Won't Share", videoId: "h1bF3gYKK44" },
      before: { title: "Before", videoId: "PqBEmfy3q0o" }
    };
    let activeTrackKey = "anaheim";
    let isPlaying = false;
    let hasStarted = false;
    let transitionId = 0;
    let isTransitioning = false;

    function activeTrack() {
      return tracks[activeTrackKey];
    }

    function setStatus(prefix) {
      if (status) status.textContent = prefix + " · " + activeTrack().title;
    }

    function updateTrackLabels() {
      const title = activeTrack().title;
      frame.title = "NIKI - " + title;
      dock.setAttribute("aria-label", "Pemutar lagu " + title + " oleh NIKI");
      toggle.setAttribute("aria-label", (isPlaying ? "Jeda " : "Putar ") + title);
    }

    function sendPlayerCommand(func, args = []) {
      if (!frame.contentWindow || !hasStarted) return;
      frame.contentWindow.postMessage(JSON.stringify({
        event: "command",
        func,
        args
      }), "https://www.youtube-nocookie.com");
    }

    function updateVolumeLabel() {
      if (volumeValue) volumeValue.textContent = volume.value + "%";
      if (hasStarted && !isTransitioning) {
        sendPlayerCommand("setVolume", [Number(volume.value)]);
      }
    }

    function startSong() {
      if (hasStarted) return;
      hasStarted = true;
      const track = activeTrack();
      frame.src = "https://www.youtube-nocookie.com/embed/" + track.videoId +
        "?autoplay=1&controls=0&disablekb=1&fs=0&loop=1&playlist=" + track.videoId +
        "&playsinline=1&rel=0&enablejsapi=1&origin=" + encodeURIComponent(window.location.origin);
      isPlaying = true;
      dock.classList.add("is-playing");
      toggle.setAttribute("aria-pressed", "true");
      toggleIcon.textContent = "Ⅱ";
      updateTrackLabels();
      setStatus("playing");
      window.setTimeout(() => sendPlayerCommand("setVolume", [Number(volume.value)]), 1100);
    }

    function fadeVolume(from, to, duration, token, onComplete) {
      const steps = 12;
      let step = 0;
      const timer = window.setInterval(() => {
        if (token !== transitionId) {
          window.clearInterval(timer);
          return;
        }
        step += 1;
        const progress = step / steps;
        const eased = progress * progress * (3 - 2 * progress);
        const nextVolume = Math.round(from + (to - from) * eased);
        sendPlayerCommand("setVolume", [nextVolume]);
        if (step >= steps) {
          window.clearInterval(timer);
          if (onComplete) onComplete();
        }
      }, duration / steps);
    }

    function changeTrack(trackKey) {
      const nextTrack = tracks[trackKey];
      if (!nextTrack || trackKey === activeTrackKey) return;

      activeTrackKey = trackKey;
      const token = ++transitionId;
      updateTrackLabels();

      if (!hasStarted) {
        setStatus("ready");
        return;
      }

      isTransitioning = true;
      const targetVolume = Number(volume.value);

      if (!isPlaying) {
        sendPlayerCommand("setVolume", [0]);
        sendPlayerCommand("cueVideoById", [{ videoId: nextTrack.videoId, startSeconds: 0 }]);
        window.setTimeout(() => {
          if (token !== transitionId) return;
          sendPlayerCommand("setVolume", [Number(volume.value)]);
          isTransitioning = false;
          setStatus("paused");
        }, 420);
        return;
      }

      fadeVolume(targetVolume, 0, 720, token, () => {
        if (token !== transitionId) return;
        sendPlayerCommand("loadVideoById", [{ videoId: nextTrack.videoId, startSeconds: 0 }]);
        window.setTimeout(() => {
          if (token !== transitionId) return;
          if (!isPlaying) {
            sendPlayerCommand("pauseVideo");
            sendPlayerCommand("setVolume", [Number(volume.value)]);
            isTransitioning = false;
            setStatus("paused");
            return;
          }
          fadeVolume(0, Number(volume.value), 920, token, () => {
            isTransitioning = false;
            setStatus("playing");
          });
        }, 320);
      });
    }

    changeAmbientTrack = changeTrack;

    function pauseSong() {
      sendPlayerCommand("pauseVideo");
      isPlaying = false;
      dock.classList.remove("is-playing");
      toggle.setAttribute("aria-pressed", "false");
      toggleIcon.textContent = "▶";
      updateTrackLabels();
      setStatus("paused");
    }

    function resumeSong() {
      sendPlayerCommand("playVideo");
      isPlaying = true;
      dock.classList.add("is-playing");
      toggle.setAttribute("aria-pressed", "true");
      toggleIcon.textContent = "Ⅱ";
      updateTrackLabels();
      setStatus("playing");
    }

    // Start on the first real interaction anywhere, without turning the player off
    // when the first interaction is the player's own play button.
    function startOnFirstInteraction(event) {
      if (event && toggle.contains(event.target)) return;
      startSong();
      document.removeEventListener("pointerdown", startOnFirstInteraction);
      document.removeEventListener("keydown", startOnFirstInteraction);
    }
    document.addEventListener("pointerdown", startOnFirstInteraction);
    document.addEventListener("keydown", startOnFirstInteraction);

    toggle.addEventListener("click", () => {
      if (!hasStarted) {
        startSong();
      } else if (isPlaying) {
        pauseSong();
      } else {
        resumeSong();
      }
    });

    volume.addEventListener("input", updateVolumeLabel);
    updateVolumeLabel();
    updateTrackLabels();
    setStatus("tap anywhere to start");
  }
  // Type the digital letter once; reduced-motion users receive the complete text immediately.
  const handwrittenLetter = $("handwrittenLetter");
  const skipLetterTyping = $("skipLetterTyping");
  const letterTypingStatus = $("letterTypingStatus");
  let letterTypingStarted = false;
  let letterTypingFinished = false;
  let letterTypingTimer = null;
  let letterTypingParagraphs = [];
  let letterTypingParagraphIndex = 0;
  let letterTypingCharacterIndex = 0;

  function finishLetterTyping() {
    if (letterTypingTimer !== null) {
      window.clearTimeout(letterTypingTimer);
      letterTypingTimer = null;
    }
    letterTypingParagraphs.forEach(item => {
      item.element.textContent = item.text;
    });
    letterTypingFinished = true;
    if (skipLetterTyping) skipLetterTyping.hidden = true;
    if (letterDoneButton) letterDoneButton.disabled = false;
    if (letterTypingStatus) letterTypingStatus.textContent = "Suratnya selesai ditulis. ✿";
  }

  function typeLetterCharacter() {
    if (letterTypingParagraphIndex >= letterTypingParagraphs.length) {
      finishLetterTyping();
      return;
    }
    const current = letterTypingParagraphs[letterTypingParagraphIndex];
    if (letterTypingCharacterIndex >= current.text.length) {
      letterTypingParagraphIndex += 1;
      letterTypingCharacterIndex = 0;
      letterTypingTimer = window.setTimeout(typeLetterCharacter, 180);
      return;
    }
    current.element.textContent += current.text.charAt(letterTypingCharacterIndex);
    letterTypingCharacterIndex += 1;
    letterTypingTimer = window.setTimeout(typeLetterCharacter, 14);
  }

  function startLetterTyping() {
    if (letterTypingStarted || letterTypingFinished || !handwrittenLetter) return;
    letterTypingStarted = true;
    letterTypingParagraphs = Array.from(handwrittenLetter.querySelectorAll("p")).map(element => ({
      element,
      text: element.textContent
    }));
    if (reducedMotion) {
      finishLetterTyping();
      return;
    }
    letterTypingParagraphs.forEach(item => { item.element.textContent = ""; });
    if (letterDoneButton) letterDoneButton.disabled = true;
    if (skipLetterTyping) skipLetterTyping.hidden = false;
    if (letterTypingStatus) letterTypingStatus.textContent = "Suratnya sedang ditulis...";
    typeLetterCharacter();
  }

  skipLetterTyping?.addEventListener("click", finishLetterTyping);

  // Reveal a tiny post-credit note after the final mascot message.
  const postCreditTrigger = $("postCreditTrigger");
  const postCreditScene = $("postCreditScene");
  postCreditTrigger?.addEventListener("click", () => {
    if (!postCreditScene || !postCreditScene.hidden) return;
    postCreditScene.hidden = false;
    postCreditScene.classList.add("is-revealed");
    postCreditTrigger.disabled = true;
    postCreditTrigger.setAttribute("aria-expanded", "true");
    postCreditTrigger.textContent = "SECRET UNLOCKED ✓";
    burstParticles(postCreditScene, 24);
    scrollToElement(postCreditScene);
  });

  // The little garden blooms one flower at a time as it is watered.
  const gardenOpenButton = $("gardenOpenButton");
  const bloomGarden = $("bloomGarden");
  const gardenWaterButton = $("gardenWaterButton");
  const gardenProgressText = $("gardenProgressText");
  const gardenStatus = $("gardenStatus");
  const gardenCompleteMessage = $("gardenCompleteMessage");
  const gardenWorld = document.querySelector(".garden-world");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const gardenFlowers = Array.from(document.querySelectorAll(".garden-flower"));
  let gardenBloomCount = 0;

  gardenOpenButton?.addEventListener("click", () => {
    if (!bloomGarden || !bloomGarden.hidden) return;
    bloomGarden.hidden = false;
    bloomGarden.classList.add("is-revealed");
    gardenOpenButton.disabled = true;
    gardenOpenButton.setAttribute("aria-expanded", "true");
    gardenOpenButton.textContent = "THE LITTLE GARDEN IS YOURS ✿";
    burstParticles(bloomGarden, 20);
    scrollToElement(bloomGarden);
    gardenWaterButton?.focus({ preventScroll: true });
  });

  gardenWaterButton?.addEventListener("click", () => {
    if (gardenBloomCount >= gardenFlowers.length) return;
    gardenWaterButton.classList.remove("is-watering");
    void gardenWaterButton.offsetWidth;
    gardenWaterButton.classList.add("is-watering");

    const flower = gardenFlowers[gardenBloomCount];
    flower?.classList.add("is-bloomed");
    gardenBloomCount += 1;
    gardenWorld?.classList.add("is-growing-stage-" + gardenBloomCount);

    if (gardenProgressText) {
      gardenProgressText.textContent = gardenBloomCount + " / " + gardenFlowers.length + " flowers blooming";
    }

    if (gardenBloomCount < gardenFlowers.length) {
      const gardenNotes = [
        "The first blooms are waking up — and tiny leaves are reaching for the sun! ✿",
        "Look at those little branches stretching higher. The garden is getting fuller! 🌱",
        "More blossoms, more greenery, more life in every corner. 🌷",
        "One last splash... let the whole garden reach for the sky! 🌳"
      ];
      if (gardenStatus) gardenStatus.textContent = gardenNotes[gardenBloomCount - 1];
      burstParticles(gardenWorld || bloomGarden, 16);
    } else {
      if (gardenStatus) gardenStatus.textContent = "You did it. The whole garden is blooming!";
      if (gardenCompleteMessage) gardenCompleteMessage.hidden = false;
      gardenWaterButton.disabled = true;
      gardenWaterButton.textContent = "A garden full of blooms ✿";
      bloomGarden?.classList.add("is-fully-bloomed");
      gardenWorld?.classList.add("is-growing-garden", "is-sakura-sky");
      document.body.classList.add("is-sakura-garden");
      if (themeColorMeta) themeColorMeta.setAttribute("content", "#eaf4ff");
      if (gardenStatus) gardenStatus.textContent = "A little sakura tree is waking up... let's give it a moment. 🌸";
      burstParticles(gardenWorld || bloomGarden, 52);
      window.setTimeout(() => {
        if (gardenStatus) gardenStatus.textContent = "There it is. A whole tree full of little blossoms, just like a new chapter. ✿";
        beginChildhoodChapter();
      }, reducedMotion ? 0 : 8000);
    }
  });

  const childhoodDoorScene = $("childhoodDoorScene");
  const childhoodDoor = $("childhoodDoor");
  const childhoodArchive = $("childhoodArchive");
  const childhoodFinalWall = $("childhoodFinalWall");
  const littleTimeCapsule = $("littleTimeCapsule");
  const timeCapsulePlayer = $("timeCapsulePlayer");
  const timeCapsuleGrid = $("timeCapsuleGrid");
  const timeCapsuleCount = $("timeCapsuleCount");
  const timeCapsuleFill = $("timeCapsuleFill");
  const timeCapsuleContinue = $("timeCapsuleContinue");
  const discoveredVideos = new Set();
  const childhoodCollectionCount = $("childhoodCollectionCount");
  const childhoodCollectionProgress = $("childhoodCollectionProgress");
  const childhoodCollectionFill = $("childhoodCollectionFill");
  const finalWallLetterButton = $("finalWallLetterButton");
  if (finalWallLetterButton) finalWallLetterButton.disabled = true;
  const defaultFinalWallButtonMarkup = finalWallLetterButton?.innerHTML || "Read the little letter";
  const replayChildhoodMemoriesButton = $("replayChildhoodMemoriesButton");
  const childhoodPolaroids = Array.from(document.querySelectorAll(".childhood-photo"));
  const childhoodLetter = $("childhoodLetter");
  const secretEnvelopeStage = $("secretEnvelopeStage");
  const secretEnvelopeButton = $("secretEnvelopeButton");
  const secretEnvelopeNote = $("secretEnvelopeNote");
  const secretEnvelopeNoteClose = $("secretEnvelopeNoteClose");
  const wishJarStage = $("wishJarStage");
  const wishJarForm = $("wishJarForm");
  const wishJarInput = $("wishJarInput");
  const wishFlightOverlay = $("wishFlightOverlay");
  const wishPaperCard = $("wishPaperCard");
  const wishPaperText = $("wishPaperText");
  const wishFlightStar = $("wishFlightStar");
  const wishSkyEnding = $("wishSkyEnding");
  const wishAgainButton = $("wishAgainButton");
  const wishLastPageButton = $("wishLastPageButton");
  const oneLastPage = $("oneLastPage");
  const childhoodPhotoLightbox = $("childhoodPhotoLightbox");
  const childhoodPhotoLightboxContent = $("childhoodPhotoLightboxContent");
  const childhoodPhotoLightboxTitle = $("childhoodPhotoLightboxTitle");
  const childhoodPhotoCaption = $("childhoodPhotoCaption");
  const childhoodPhotoCaptions = {
    "1": "Look at you... such a tiny little sunshine. ☀️",
    "2": "A little face, a whole world of wonder. ✨",
    "3": "Tiny Eilien, big main-character energy. ♡",
    "4": "Too cute for just one scrapbook page. 🌷",
    "5": "And look at you now... still carrying that little spark. 🤍"
  };
  const childhoodPhotoClose = $("childhoodPhotoClose");
  const childhoodLetterCopy = $("childhoodLetterCopy");
  const childhoodLetterTypingStatus = $("childhoodLetterTypingStatus");
  const skipChildhoodLetterTyping = $("skipChildhoodLetterTyping");
  let openedMemories = new Set();
  let finalWallStarted = false;
  let finalWallButtonArmed = false;
  let finalWallArmTimer = null;
  let wishJarTimers = [];
  let activeChildhoodPhoto = null;
  let childhoodLetterTypingStarted = false;
  let childhoodLetterTypingFinished = false;
  let childhoodLetterTypingTimer = null;
  let childhoodLetterParagraphs = [];
  let childhoodLetterParagraphIndex = 0;
  let childhoodLetterCharacterIndex = 0;

  function updateChildhoodCollectionProgress() {
    const count = Math.min(openedMemories.size, childhoodPolaroids.length);
    if (childhoodCollectionCount) {
      childhoodCollectionCount.textContent = count + " / " + childhoodPolaroids.length + " MEMORIES DISCOVERED";
    }
    if (childhoodCollectionProgress) {
      childhoodCollectionProgress.setAttribute("aria-valuenow", String(count));
    }
    if (childhoodCollectionFill) {
      childhoodCollectionFill.style.width = (childhoodPolaroids.length ? count / childhoodPolaroids.length * 100 : 0) + "%";
    }
  }

  function resetFinalWallButtonArm() {
    if (finalWallArmTimer !== null) {
      window.clearTimeout(finalWallArmTimer);
      finalWallArmTimer = null;
    }
    finalWallButtonArmed = false;
    if (finalWallLetterButton) {
      finalWallLetterButton.innerHTML = defaultFinalWallButtonMarkup;
      finalWallLetterButton.removeAttribute("aria-label");
    }
  }

  function revealChildhoodFinalWall() {
    if (!childhoodFinalWall || finalWallStarted || openedMemories.size !== childhoodPolaroids.length) return;
    finalWallStarted = true;
    if (secretEnvelopeStage) {
      secretEnvelopeStage.hidden = true;
      secretEnvelopeStage.classList.remove("is-ready", "is-photo-corner");
    }
    if (secretEnvelopeNote) {
      secretEnvelopeNote.hidden = true;
      secretEnvelopeNote.classList.remove("is-visible", "is-photo-corner-note");
    }
    secretEnvelopeButton?.classList.remove("is-open");
    secretEnvelopeButton?.setAttribute("aria-expanded", "false");

    const stage = document.createElement("div");
    stage.className = "childhood-memory-merge-stage";
    stage.setAttribute("aria-hidden", "true");
    document.body.classList.add("is-final-wall-open");
    document.body.appendChild(stage);

    const flightCards = [];
    childhoodPolaroids.forEach((photo, index) => {
      const rect = photo.getBoundingClientRect();
      const clone = photo.cloneNode(true);
      clone.classList.remove("childhood-photo", "is-open", "is-opening", "is-merging");
      clone.classList.add("memory-flight-card");
      clone.style.boxSizing = "border-box";
      clone.disabled = true;
      clone.removeAttribute("aria-label");
      clone.removeAttribute("aria-pressed");
      clone.setAttribute("aria-hidden", "true");
      clone.style.left = rect.left + "px";
      clone.style.top = rect.top + "px";
      clone.style.width = rect.width + "px";
      clone.style.height = rect.height + "px";
      clone.style.zIndex = String(20 + index);
      clone.style.transform = "rotate(0deg) scale(1)";
      stage.appendChild(clone);
      photo.classList.add("is-merging");
      flightCards.push(clone);
    });

    const targetWidth = Math.min(164, Math.max(112, window.innerWidth * 0.22));
    const targetHeight = targetWidth * 1.28;
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight * 0.5;
    const xOffsets = [-18, -9, 0, 9, 18];
    const yOffsets = [8, -6, 2, -5, 7];
    const rotations = [-10, -5, 0, 5, 10];

    requestAnimationFrame(() => {
      flightCards.forEach((card, index) => {
        card.style.left = (centerX - targetWidth / 2 + xOffsets[index]) + "px";
        card.style.top = (centerY - targetHeight / 2 + yOffsets[index]) + "px";
        card.style.width = targetWidth + "px";
        card.style.height = targetHeight + "px";
        card.style.transform = "rotate(" + rotations[index] + "deg) scale(.96)";
        card.style.transitionDelay = (index * 60) + "ms";
      });
    });

    // The five real photo cards meet in the centre, then burst apart into light.
    window.setTimeout(() => {
      const flash = document.createElement("span");
      flash.className = "memory-merge-flash";
      stage.appendChild(flash);

      const symbols = ["✦", "✧", "✿", "·", "✧", "✦", "❀", "·"];
      for (let index = 0; index < 36; index += 1) {
        const angle = (Math.PI * 2 * index) / 36;
        const distance = 100 + (index % 4) * 42;
        const spark = document.createElement("span");
        spark.className = "memory-merge-spark";
        spark.textContent = symbols[index % symbols.length];
        spark.style.setProperty("--spark-x", (Math.cos(angle) * distance) + "px");
        spark.style.setProperty("--spark-y", (Math.sin(angle) * distance) + "px");
        spark.style.setProperty("--spark-rotation", ((index * 47) % 360) + "deg");
        spark.style.animationDelay = ((index % 6) * 22) + "ms";
        stage.appendChild(spark);
      }

      stage.classList.add("is-bursting");
      flightCards.forEach((card, index) => {
        const angle = (-Math.PI / 2) + (index * Math.PI * 2 / flightCards.length);
        card.style.setProperty("--blast-x", (Math.cos(angle) * (210 + index * 18)) + "px");
        card.style.setProperty("--blast-y", (Math.sin(angle) * (190 + index * 14)) + "px");
        card.style.setProperty("--blast-rotation", (index % 2 ? 95 : -95) + "deg");
        card.classList.add("is-bursting");
      });

      window.setTimeout(() => {
        flightCards.forEach(card => card.remove());
        stage.classList.add("is-fading");
        childhoodFinalWall.hidden = false;
        childhoodFinalWall.classList.add("is-revealed");
        // The button only becomes clickable after its entrance animation has fully settled.
        if (finalWallLetterButton) {
          finalWallLetterButton.disabled = true;
          window.setTimeout(() => {
            if (!childhoodFinalWall.hidden) finalWallLetterButton.disabled = false;
          }, reducedMotion ? 450 : 3600);
        }
        requestAnimationFrame(() => {
          window.setTimeout(() => stage.remove(), reducedMotion ? 0 : 650);
        });
      }, reducedMotion ? 0 : 760);
    }, reducedMotion ? 0 : 1550);
  }

  function beginChildhoodChapter() {
    if (postCreditScene && postCreditScene.parentElement !== document.body) {
      document.body.appendChild(postCreditScene);
    }
    document.body.classList.add("is-childhood-transition");
    const centerPieces = [
      bloomGarden?.querySelector(".garden-kicker"),
      $("gardenTitle"),
      $("bloomGardenTitle"),
      bloomGarden?.querySelector(".garden-subtitle"),
      $("gardenProgressText")?.parentElement,
      gardenStatus,
      gardenWaterButton,
      gardenCompleteMessage
    ].filter(Boolean);
    centerPieces.forEach(piece => piece.classList.add("garden-center-fade"));
    window.setTimeout(() => {
      centerPieces.forEach(piece => { piece.hidden = true; });
      if (childhoodDoorScene) {
        childhoodDoorScene.hidden = false;
        childhoodDoorScene.classList.add("is-arriving");
        scrollToElement(childhoodDoorScene);
      }
    }, reducedMotion ? 0 : 1250);
  }

  childhoodDoor?.addEventListener("click", () => {
    if (childhoodDoor.classList.contains("is-opening")) return;
    childhoodDoor.classList.add("is-opening");
    document.body.classList.add("is-childhood-gallery");
    burstParticles(childhoodDoor, 22);
    window.setTimeout(() => {
      if (childhoodDoorScene) childhoodDoorScene.hidden = true;
      if (childhoodArchive) {
        childhoodArchive.hidden = false;
        childhoodArchive.classList.add("is-revealed");
        showSecretEnvelopeForPhotoStage();
        scrollToElement(childhoodArchive);
      }
    }, reducedMotion ? 0 : 1150);
  });

  function finishChildhoodLetterTyping() {
    if (childhoodLetterTypingTimer !== null) {
      window.clearTimeout(childhoodLetterTypingTimer);
      childhoodLetterTypingTimer = null;
    }
    childhoodLetterParagraphs.forEach(item => { item.element.textContent = item.text; });
    childhoodLetterTypingFinished = true;
    childhoodLetterCopy?.classList.remove("is-typing");
    childhoodLetterCopy?.classList.add("is-finished");
    if (childhoodLetterTypingStatus) {
      childhoodLetterTypingStatus.hidden = false;
      childhoodLetterTypingStatus.textContent = "A little note, written just for you. ✿";
    }
    if (skipChildhoodLetterTyping) skipChildhoodLetterTyping.hidden = true;
    if (wishJarStage) {
      wishJarStage.hidden = false;
      requestAnimationFrame(() => wishJarStage.classList.add("is-ready"));
    }
  }

  function typeChildhoodLetterCharacter() {
    if (childhoodLetterParagraphIndex >= childhoodLetterParagraphs.length) {
      finishChildhoodLetterTyping();
      return;
    }
    const current = childhoodLetterParagraphs[childhoodLetterParagraphIndex];
    if (childhoodLetterCharacterIndex >= current.text.length) {
      childhoodLetterParagraphIndex += 1;
      childhoodLetterCharacterIndex = 0;
      childhoodLetterTypingTimer = window.setTimeout(typeChildhoodLetterCharacter, 240);
      return;
    }
    current.element.textContent += current.text.charAt(childhoodLetterCharacterIndex);
    childhoodLetterCharacterIndex += 1;
    childhoodLetterTypingTimer = window.setTimeout(typeChildhoodLetterCharacter, 19);
  }

  function startChildhoodLetterTyping() {
    if (childhoodLetterTypingStarted || childhoodLetterTypingFinished || !childhoodLetterCopy) return;
    childhoodLetterTypingStarted = true;
    childhoodLetterParagraphs = Array.from(childhoodLetterCopy.querySelectorAll("p")).map(element => ({
      element,
      text: element.textContent
    }));
    if (childhoodLetterTypingStatus) {
      childhoodLetterTypingStatus.hidden = false;
      childhoodLetterTypingStatus.textContent = "Writing a little note...";
    }
    if (reducedMotion) {
      finishChildhoodLetterTyping();
      return;
    }
    childhoodLetterParagraphs.forEach(item => { item.element.textContent = ""; });
    childhoodLetterCopy.classList.add("is-typing");
    if (skipChildhoodLetterTyping) skipChildhoodLetterTyping.hidden = false;
    typeChildhoodLetterCharacter();
  }

  function updateTimeCapsuleProgress() {
    const count = discoveredVideos.size;
    const total = timeCapsuleGrid?.querySelectorAll(".time-capsule-card").length || 0;
    if (timeCapsuleCount) timeCapsuleCount.textContent = count + " / " + total + " LITTLE MEMORIES DISCOVERED";
    if (timeCapsuleFill) timeCapsuleFill.style.width = (total ? count / total * 100 : 0) + "%";
    if (timeCapsuleContinue) timeCapsuleContinue.disabled = count < total;
  }

  function stopTimeCapsuleVideo() {
    if (!timeCapsulePlayer) return;
    const frame = timeCapsulePlayer.querySelector("iframe");
    if (frame) {
      try {
        frame.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "stopVideo", args: [] }), "https://www.youtube-nocookie.com");
      } catch (_) {}
      frame.src = "about:blank";
      frame.remove();
    }
  }

  function openTimeCapsuleVideo(card) {
    if (!card || !timeCapsulePlayer) return;
    stopTimeCapsuleVideo();
    const videoId = card.dataset.video;
    if (!videoId) return;
    discoveredVideos.add(videoId);
    timeCapsuleGrid?.querySelectorAll(".time-capsule-card").forEach(item => {
      const active = item === card;
      item.classList.toggle("is-selected", active);
      item.setAttribute("aria-pressed", active ? "true" : "false");
    });
    const frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) + "?autoplay=1&rel=0&enablejsapi=1&origin=" + encodeURIComponent(window.location.origin);
    frame.title = "Eilien childhood memory " + card.dataset.memory;
    frame.loading = "lazy";
    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    timeCapsulePlayer.replaceChildren(frame);
    const status = document.createElement("p");
    status.className = "time-capsule-now-playing";
    status.textContent = "Now playing · Memory No. " + String(card.dataset.memory).padStart(2, "0");
    timeCapsulePlayer.appendChild(status);
    updateTimeCapsuleProgress();
  }

  function revealTimeCapsule() {
    if (!littleTimeCapsule || !littleTimeCapsule.hidden) return;
    if (childhoodFinalWall) {
      childhoodFinalWall.hidden = true;
      childhoodFinalWall.classList.remove("is-revealed");
    }
    littleTimeCapsule.hidden = false;
    littleTimeCapsule.classList.add("is-revealed");
    scrollToElement(littleTimeCapsule);
    updateTimeCapsuleProgress();
  }

  function revealOneLastPage() {
    if (!oneLastPage) return;
    oneLastPage.hidden = false;
    oneLastPage.classList.add("is-revealed");
    // Dismiss the full-screen wish sky so the final page and its navigation are clickable.
    if (wishFlightOverlay) {
      wishFlightOverlay.classList.remove("is-active");
      wishFlightOverlay.hidden = true;
    }
    if (wishJarStage) wishJarStage.hidden = true;
    requestAnimationFrame(() => scrollToElement(oneLastPage));
  }

  wishLastPageButton?.addEventListener("click", event => {
    event.preventDefault();
    revealOneLastPage();
  });

  function revealChildhoodLetter() {
    if (!childhoodLetter || !childhoodLetter.hidden) return;
    stopTimeCapsuleVideo();
    if (littleTimeCapsule) littleTimeCapsule.hidden = true;
    changeAmbientTrack("before");
    childhoodLetter.hidden = false;
    childhoodLetter.classList.add("is-revealed");
    burstParticles(childhoodLetter, 20);
    scrollToElement(childhoodLetter);
    startChildhoodLetterTyping();
  }

  timeCapsuleGrid?.addEventListener("click", event => {
    const card = event.target.closest(".time-capsule-card");
    if (card) openTimeCapsuleVideo(card);
  });
  timeCapsuleContinue?.addEventListener("click", () => {
    const total = timeCapsuleGrid?.querySelectorAll(".time-capsule-card").length || 0;
    if (discoveredVideos.size !== total) return;
    revealChildhoodLetter();
  });

  function showSecretEnvelopeForPhotoStage() {
    if (!secretEnvelopeStage) return;
    if (secretEnvelopeStage.parentElement !== document.body) {
      document.body.appendChild(secretEnvelopeStage);
    }
    secretEnvelopeStage.hidden = false;
    secretEnvelopeStage.classList.add("is-photo-corner");
    requestAnimationFrame(() => secretEnvelopeStage.classList.add("is-ready"));
  }

  function closeSecretEnvelopeNote() {
    if (!secretEnvelopeNote || secretEnvelopeNote.hidden) return;
    secretEnvelopeNote.classList.remove("is-visible", "is-photo-corner-note");
    secretEnvelopeNote.hidden = true;
    secretEnvelopeButton?.classList.remove("is-open");
    secretEnvelopeButton?.setAttribute("aria-expanded", "false");
    secretEnvelopeButton?.focus({ preventScroll: true });
  }

  function clearWishJarTimers() {
    wishJarTimers.forEach(timer => window.clearTimeout(timer));
    wishJarTimers = [];
  }

  function resetWishJar(hideStage = false) {
    clearWishJarTimers();
    if (wishJarStage) {
      wishJarStage.hidden = hideStage;
      if (hideStage) wishJarStage.classList.remove("is-ready");
      else wishJarStage.classList.add("is-ready");
    }
    if (wishJarForm) wishJarForm.hidden = false;
    if (wishJarInput) {
      wishJarInput.disabled = false;
      wishJarInput.value = "";
    }
    if (wishFlightOverlay) {
      wishFlightOverlay.hidden = true;
      wishFlightOverlay.classList.remove("is-active");
    }
    wishPaperCard?.classList.remove("is-folding");
    wishFlightStar?.classList.remove("is-launching");
    if (wishPaperText) wishPaperText.textContent = "";
    if (wishSkyEnding) {
      wishSkyEnding.hidden = true;
      wishSkyEnding.classList.remove("is-visible");
    }
  }

  function replayChildhoodMemories() {
    if (childhoodLetterTypingTimer !== null) {
      window.clearTimeout(childhoodLetterTypingTimer);
      childhoodLetterTypingTimer = null;
    }

    childhoodLetterParagraphs.forEach(item => { item.element.textContent = item.text; });
    childhoodLetterParagraphs = [];
    childhoodLetterParagraphIndex = 0;
    childhoodLetterCharacterIndex = 0;
    childhoodLetterTypingStarted = false;
    childhoodLetterTypingFinished = false;
    childhoodLetterCopy?.classList.remove("is-typing", "is-finished");
    if (childhoodLetterTypingStatus) {
      childhoodLetterTypingStatus.hidden = true;
      childhoodLetterTypingStatus.textContent = "Writing a little note...";
    }
    if (skipChildhoodLetterTyping) skipChildhoodLetterTyping.hidden = true;

    if (childhoodLetter) {
      childhoodLetter.hidden = true;
      childhoodLetter.classList.remove("is-revealed");
    }
    if (oneLastPage) {
      oneLastPage.hidden = true;
      oneLastPage.classList.remove("is-revealed");
    }
    if (littleTimeCapsule) {
      littleTimeCapsule.hidden = true;
      littleTimeCapsule.classList.remove("is-revealed");
    }
    discoveredVideos.clear();
    timeCapsuleGrid?.querySelectorAll(".time-capsule-card").forEach(card => {
      card.classList.remove("is-selected");
      card.setAttribute("aria-pressed", "false");
    });
    stopTimeCapsuleVideo();
    if (timeCapsulePlayer) {
      timeCapsulePlayer.innerHTML = '<div class="time-capsule-player-placeholder"><span>✿</span><strong>Choose a little memory</strong><small>Your next surprise is waiting.</small></div>';
    }
    updateTimeCapsuleProgress();
    if (secretEnvelopeStage) {
      secretEnvelopeStage.hidden = true;
      secretEnvelopeStage.classList.remove("is-ready", "is-photo-corner");
    }
    secretEnvelopeButton?.classList.remove("is-open");
    secretEnvelopeButton?.setAttribute("aria-expanded", "false");
    if (secretEnvelopeNote) {
      secretEnvelopeNote.hidden = true;
      secretEnvelopeNote.classList.remove("is-visible", "is-photo-corner-note");
    }
    resetWishJar(true);
    if (childhoodFinalWall) {
      childhoodFinalWall.hidden = true;
      childhoodFinalWall.classList.remove("is-revealed", "is-leaving");
    }
    resetFinalWallButtonArm();
    if (finalWallLetterButton) finalWallLetterButton.disabled = true;

    document.querySelectorAll(".childhood-memory-merge-stage").forEach(stage => stage.remove());
    document.body.classList.remove("is-final-wall-open");

    if (childhoodPhotoLightbox) {
      childhoodPhotoLightbox.classList.remove("is-visible");
      childhoodPhotoLightbox.hidden = true;
    }
    childhoodPhotoLightboxContent?.replaceChildren();
    activeChildhoodPhoto = null;

    openedMemories.clear();
    finalWallStarted = false;
    childhoodPolaroids.forEach((photo, index) => {
      photo.classList.remove("is-open", "is-opening", "is-merging");
      photo.setAttribute("aria-pressed", "false");
      photo.setAttribute("aria-label", "Turn over childhood photo " + (index + 1));
    });
    updateChildhoodCollectionProgress();

    showSecretEnvelopeForPhotoStage();
    scrollToElement(childhoodArchive);
    window.setTimeout(() => childhoodPolaroids[0]?.focus({ preventScroll: true }), reducedMotion ? 0 : 450);
  }

  function closeChildhoodPhoto() {
    if (!childhoodPhotoLightbox || childhoodPhotoLightbox.hidden) return;
    childhoodPhotoLightbox.classList.remove("is-visible");
    window.setTimeout(() => {
      childhoodPhotoLightbox.hidden = true;
      if (activeChildhoodPhoto) activeChildhoodPhoto.focus({ preventScroll: true });
      activeChildhoodPhoto = null;
      if (openedMemories.size === childhoodPolaroids.length) revealChildhoodFinalWall();
    }, reducedMotion ? 0 : 240);
  }

  childhoodPhotoClose?.addEventListener("click", closeChildhoodPhoto);
  childhoodPhotoLightbox?.addEventListener("click", event => {
    if (event.target === childhoodPhotoLightbox) closeChildhoodPhoto();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeChildhoodPhoto();
  });
  skipChildhoodLetterTyping?.addEventListener("click", finishChildhoodLetterTyping);
  secretEnvelopeButton?.addEventListener("click", () => {
    if (!secretEnvelopeButton || !secretEnvelopeNote || secretEnvelopeButton.classList.contains("is-open")) return;
    secretEnvelopeButton.classList.add("is-open");
    secretEnvelopeButton.setAttribute("aria-expanded", "true");
    // Render the note directly on the page layer so the bouncing envelope animation cannot affect its position.
    if (secretEnvelopeNote.parentElement !== document.body) {
      document.body.appendChild(secretEnvelopeNote);
    }
    secretEnvelopeNote.classList.add("is-photo-corner-note");
    secretEnvelopeNote.hidden = false;
    requestAnimationFrame(() => secretEnvelopeNote.classList.add("is-visible"));
    secretEnvelopeNoteClose?.focus({ preventScroll: true });
  });
  secretEnvelopeNoteClose?.addEventListener("click", closeSecretEnvelopeNote);

  wishJarForm?.addEventListener("submit", event => {
    event.preventDefault();
    if (!wishJarInput || !wishFlightOverlay || !wishPaperCard || !wishFlightStar) return;
    const wish = wishJarInput.value.trim();
    if (!wish) {
      wishJarInput.focus();
      return;
    }

    clearWishJarTimers();
    wishPaperText.textContent = wish;
    wishJarInput.disabled = true;
    wishJarForm.hidden = true;
    // Move the full-screen night sky outside the animated letter card so it covers the viewport.
    if (wishFlightOverlay.parentElement !== document.body) {
      document.body.appendChild(wishFlightOverlay);
    }
    wishFlightOverlay.hidden = false;
    requestAnimationFrame(() => wishFlightOverlay.classList.add("is-active"));

    // The written wish folds into a star, which then travels into the night sky.
    wishJarTimers.push(window.setTimeout(() => {
      wishPaperCard.classList.add("is-folding");
    }, reducedMotion ? 0 : 1050));
    wishJarTimers.push(window.setTimeout(() => {
      wishFlightStar.classList.add("is-launching");
    }, reducedMotion ? 0 : 2490));
    wishJarTimers.push(window.setTimeout(() => {
      if (wishSkyEnding) {
        wishSkyEnding.hidden = false;
        requestAnimationFrame(() => wishSkyEnding.classList.add("is-visible"));
      }
      wishAgainButton?.focus({ preventScroll: true });
    }, reducedMotion ? 250 : 7100));
  });

  wishAgainButton?.addEventListener("click", () => {
    resetWishJar(false);
    scrollToElement(wishJarStage);
    wishJarInput?.focus({ preventScroll: true });
  });

  finalWallLetterButton?.addEventListener("click", () => {
    if (!childhoodFinalWall || childhoodFinalWall.hidden || finalWallLetterButton.disabled) return;

    // First click arms the action; a second deliberate click opens the letter.
    if (!finalWallButtonArmed) {
      finalWallButtonArmed = true;
      finalWallLetterButton.textContent = "Tap again to open the letter";
      finalWallLetterButton.setAttribute("aria-label", "Tap again to open the little letter");
      finalWallArmTimer = window.setTimeout(resetFinalWallButtonArm, 3500);
      return;
    }

    resetFinalWallButtonArm();
    finalWallLetterButton.disabled = true;
    childhoodFinalWall.classList.add("is-leaving");
    window.setTimeout(() => {
      document.body.classList.remove("is-final-wall-open");
      revealTimeCapsule();
    }, reducedMotion ? 0 : 420);
  });

  replayChildhoodMemoriesButton?.addEventListener("click", replayChildhoodMemories);

  function openChildhoodPhotoPreview(photo, memory) {
    activeChildhoodPhoto = photo;
    const photoImage = photo.querySelector(".childhood-photo-image");
    if (childhoodPhotoLightboxContent) {
      childhoodPhotoLightboxContent.replaceChildren(photoImage ? photoImage.cloneNode(true) : document.createTextNode("✿"));
    }
    if (childhoodPhotoLightboxTitle) {
      childhoodPhotoLightboxTitle.textContent = "Little memory " + String(memory).padStart(2, "0");
    }
    if (childhoodPhotoCaption) {
      childhoodPhotoCaption.textContent = childhoodPhotoCaptions[String(memory)] || "A little memory, kept close. ✿";
    }
    if (childhoodPhotoLightbox) {
      if (childhoodPhotoLightbox.parentElement !== document.body) {
        document.body.appendChild(childhoodPhotoLightbox);
      }
      childhoodPhotoLightbox.hidden = false;
      requestAnimationFrame(() => childhoodPhotoLightbox.classList.add("is-visible"));
    }
    childhoodPhotoClose?.focus({ preventScroll: true });
  }

  childhoodPolaroids.forEach(photo => {
    photo.addEventListener("click", () => {
      const memory = photo.dataset.memory;
      if (!memory) return;

      // First click turns the card over. A later click opens the revealed photo.
      if (!openedMemories.has(memory)) {
        openedMemories.add(memory);
        updateChildhoodCollectionProgress();
        photo.classList.add("is-open", "is-opening");
        photo.setAttribute("aria-pressed", "true");
        photo.setAttribute("aria-label", "View childhood photo " + memory);
        window.setTimeout(() => photo.classList.remove("is-opening"), 900);
        burstParticles(photo, 18);

        if (openedMemories.size === childhoodPolaroids.length) {
          window.setTimeout(revealChildhoodFinalWall, reducedMotion ? 0 : 1250);
        }
        return;
      }

      openChildhoodPhotoPreview(photo, memory);
    });
  });

    // A restrained cursor glow follows the pointer on devices with a precise pointer.
  const cursorGlow = $("cursorGlow");
  if (cursorGlow && !reducedMotion && window.matchMedia("(pointer: fine)").matches) {
    let cursorFrame = 0;
    let cursorX = window.innerWidth / 2;
    let cursorY = window.innerHeight / 2;
    window.addEventListener("pointermove", event => {
      cursorX = event.clientX;
      cursorY = event.clientY;
      if (cursorFrame) return;
      cursorFrame = window.requestAnimationFrame(() => {
        cursorGlow.style.setProperty("--cursor-x", cursorX + "px");
        cursorGlow.style.setProperty("--cursor-y", cursorY + "px");
        cursorFrame = 0;
      });
    }, { passive: true });
    window.addEventListener("blur", () => cursorGlow.classList.add("is-away"));
    window.addEventListener("focus", () => cursorGlow.classList.remove("is-away"));
  }

  setupAmbientPlayer();

  updateProgress();
})();
