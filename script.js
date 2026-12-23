document.addEventListener("DOMContentLoaded", () => {

  const cover = document.getElementById("cover");
  const gateScreen = document.getElementById("gateScreen");
  const mainInvitation = document.getElementById("mainInvitation");

  const openButton = document.getElementById("openInvitation");
  const enterButton = document.getElementById("enterInvitation");

  const audio = document.getElementById("weddingMusic");
  const musicToggle = document.getElementById("musicToggle");
  const musicIcon = document.getElementById("musicIcon");
  const musicLabel = document.getElementById("musicLabel");

  const scratchCanvas = document.getElementById("scratchCanvas");
  const scratchHint = document.getElementById("scratchHint");
  const venueFullscreen = document.getElementById("venueFullscreen");

  let scratchContext = null;
  let scratchStarted = false;
  let scratchRevealed = false;
  let pointerDown = false;
  let resizeTimer = null;
  let venueTimer = null;

  // =====================================
  // MUSIC
  // =====================================

  function updateMusicButton() {

    const playing = !audio.paused;

    musicIcon.textContent = playing ? "♫" : "♪";
    musicLabel.textContent = playing ? "Pause Music" : "Play Music";

    musicToggle.setAttribute(
      "aria-label",
      playing ? "Pause wedding music" : "Play wedding music"
    );

  }

  async function playMusic() {

    try {

      await audio.play();
      updateMusicButton();

    } catch (error) {

      updateMusicButton();

      console.warn(
        "Music could not start. Check assets/wedding-music.mp3.",
        error
      );

    }

  }

  function pauseMusic() {

    audio.pause();
    updateMusicButton();

  }

  musicToggle.addEventListener("click", () => {

    if (audio.paused) {
      playMusic();
    } else {
      pauseMusic();
    }

  });

  audio.addEventListener("play", updateMusicButton);
  audio.addEventListener("pause", updateMusicButton);

  audio.addEventListener("error", () => {
    console.error(
      "Audio file missing or unsupported. Expected assets/wedding-music.mp3"
    );
  });

  updateMusicButton();


  // =====================================
  // OPENING COVER
  // =====================================

  openButton.addEventListener("click", () => {

    // Browsers generally require a user action
    // before allowing audio playback.

    playMusic();

    cover.classList.add("screen-exit");

    window.setTimeout(() => {

      cover.hidden = true;

      gateScreen.hidden = false;
      gateScreen.classList.add("screen-enter");

    }, 550);

  });


  // =====================================
  // OPEN THE GATE
  // =====================================

  enterButton.addEventListener("click", () => {

    if (gateScreen.classList.contains("is-opening")) {
      return;
    }

    gateScreen.classList.add("is-opening");
    enterButton.disabled = true;

    window.setTimeout(() => {

      gateScreen.hidden = true;

      mainInvitation.hidden = false;

      window.scrollTo({
        top: 0,
        behavior: "auto"
      });

      initializeScratchCard();
      initializeRevealAnimations();

    }, 1450);

  });


  // =====================================
  // SCRATCH CARD INITIALIZATION
  // =====================================

  function initializeScratchCard() {

    if (
      !scratchCanvas ||
      scratchStarted ||
      scratchRevealed
    ) {
      return;
    }

    const rect = scratchCanvas.getBoundingClientRect();

    if (!rect.width || !rect.height) {
      return;
    }

    scratchStarted = true;

    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      2
    );

    scratchCanvas.width = Math.round(
      rect.width * pixelRatio
    );

    scratchCanvas.height = Math.round(
      rect.height * pixelRatio
    );

    scratchContext = scratchCanvas.getContext(
      "2d",
      { willReadFrequently: true }
    );

    scratchContext.setTransform(
      pixelRatio,
      0,
      0,
      pixelRatio,
      0,
      0
    );

    // Champagne gold surface.

    const gradient = scratchContext.createLinearGradient(
      0,
      0,
      rect.width,
      rect.height
    );

    gradient.addColorStop(0, "#a87c42");
    gradient.addColorStop(0.35, "#ead7aa");
    gradient.addColorStop(0.65, "#b68b50");
    gradient.addColorStop(1, "#7c552f");

    scratchContext.fillStyle = gradient;

    scratchContext.fillRect(
      0,
      0,
      rect.width,
      rect.height
    );

    // Decorative texture.

    scratchContext.fillStyle = "rgba(255,255,255,0.12)";

    for (let i = 0; i < 180; i++) {

      const x = Math.random() * rect.width;
      const y = Math.random() * rect.height;

      scratchContext.beginPath();

      scratchContext.arc(
        x,
        y,
        Math.random() * 2 + 0.5,
        0,
        Math.PI * 2
      );

      scratchContext.fill();

    }

    // Text on scratch surface.

    scratchContext.textAlign = "center";
    scratchContext.fillStyle = "#422719";

    scratchContext.font =
      "600 12px Montserrat, sans-serif";

    scratchContext.fillText(
      "A SPECIAL INVITATION",
      rect.width / 2,
      rect.height / 2 - 28
    );

    scratchContext.font =
      "italic 35px Georgia, serif";

    scratchContext.fillText(
      "Scratch to Reveal",
      rect.width / 2,
      rect.height / 2 + 16
    );

    scratchContext.font =
      "12px Montserrat, sans-serif";

    scratchContext.fillText(
      "✧ KHUSHI & AKHILESH ✧",
      rect.width / 2,
      rect.height / 2 + 48
    );

    // Inner border.

    scratchContext.globalAlpha = 0.2;
    scratchContext.strokeStyle = "#fff5d8";
    scratchContext.lineWidth = 1;

    scratchContext.strokeRect(
      12,
      12,
      rect.width - 24,
      rect.height - 24
    );

    scratchContext.globalAlpha = 1;

  }


  // =====================================
  // SCRATCH ACTION
  // =====================================

  function scratchAt(event) {

    if (
      !pointerDown ||
      scratchRevealed ||
      !scratchContext
    ) {
      return;
    }

    const rect = scratchCanvas.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    scratchContext.globalCompositeOperation =
      "destination-out";

    scratchContext.beginPath();

    scratchContext.arc(
      x,
      y,
      24,
      0,
      Math.PI * 2
    );

    scratchContext.fill();

    checkScratchProgress();

  }


  // =====================================
  // CHECK SCRATCH PROGRESS
  // =====================================

  function checkScratchProgress() {

    if (!scratchContext || scratchRevealed) {
      return;
    }

    const pixels = scratchContext.getImageData(
      0,
      0,
      scratchCanvas.width,
      scratchCanvas.height
    ).data;

    const step = 24;

    let transparent = 0;
    let samples = 0;

    for (
      let y = 0;
      y < scratchCanvas.height;
      y += step
    ) {

      for (
        let x = 0;
        x < scratchCanvas.width;
        x += step
      ) {

        const alphaIndex =
          (y * scratchCanvas.width + x) * 4 + 3;

        if (pixels[alphaIndex] < 100) {
          transparent++;
        }

        samples++;

      }

    }

    const progress = samples
      ? transparent / samples
      : 0;

    if (progress > 0.38) {
      revealScratchCard();
    }

  }


  // =====================================
  // REVEAL SCRATCH CARD
  // =====================================

  function revealScratchCard() {

    if (scratchRevealed) {
      return;
    }

    scratchRevealed = true;
    pointerDown = false;

    scratchCanvas.style.transition = "opacity .6s ease";
    scratchCanvas.style.opacity = "0";

    scratchHint.textContent =
      "The celebration awaits you ♡";

    window.setTimeout(() => {

      scratchCanvas.style.display = "none";

      showVenueReveal();

    }, 650);

  }


  // =====================================
  // FULLSCREEN VENUE REVEAL
  // =====================================

  function showVenueReveal() {

    venueFullscreen.classList.add("show");

    venueFullscreen.setAttribute(
      "aria-hidden",
      "false"
    );

    clearTimeout(venueTimer);

    venueTimer = window.setTimeout(() => {

      venueFullscreen.classList.remove("show");

      venueFullscreen.setAttribute(
        "aria-hidden",
        "true"
      );

    }, 2800);

  }


  // =====================================
  // SCRATCH POINTER EVENTS
  // =====================================

  scratchCanvas.addEventListener(
    "pointerdown",
    (event) => {

      if (scratchRevealed) {
        return;
      }

      pointerDown = true;

      scratchCanvas.setPointerCapture(
        event.pointerId
      );

      scratchAt(event);

    }
  );

  scratchCanvas.addEventListener(
    "pointermove",
    scratchAt
  );

  [
    "pointerup",
    "pointercancel",
    "lostpointercapture"
  ].forEach((type) => {

    scratchCanvas.addEventListener(
      type,
      () => {
        pointerDown = false;
      }
    );

  });


  // =====================================
  // SCROLL ANIMATIONS
  // =====================================

  function initializeRevealAnimations() {

    const elements = document.querySelectorAll(
      "#mainInvitation .reveal"
    );

    if (!("IntersectionObserver" in window)) {

      elements.forEach((element) => {
        element.classList.add("visible");
      });

      return;
    }

    const observer = new IntersectionObserver(

      (entries, currentObserver) => {

        entries.forEach((entry) => {

          if (entry.isIntersecting) {

            entry.target.classList.add("visible");

            currentObserver.unobserve(
              entry.target
            );

          }

        });

      },

      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
      }

    );

    elements.forEach((element) => {
      observer.observe(element);
    });

  }


  // =====================================
  // RESIZE HANDLING
  // =====================================

  // Avoid resetting the scratch card after
  // the visitor has started scratching it.

  window.addEventListener("resize", () => {

    if (
      scratchStarted ||
      scratchRevealed ||
      mainInvitation.hidden
    ) {
      return;
    }

    clearTimeout(resizeTimer);

    resizeTimer = window.setTimeout(
      initializeScratchCard,
      250
    );

  });

});