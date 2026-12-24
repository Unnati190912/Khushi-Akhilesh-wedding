document.addEventListener("DOMContentLoaded", () => {
  const cover = document.getElementById("cover");
  const gateScreen = document.getElementById("gateScreen");
  const mainInvitation = document.getElementById("mainInvitation");

  const openInvitation = document.getElementById("openInvitation");
  const enterInvitation = document.getElementById("enterInvitation");

  const music = document.getElementById("weddingMusic");
  const musicToggle = document.getElementById("musicToggle");
  const musicIcon = document.getElementById("musicIcon");
  const musicLabel = document.getElementById("musicLabel");

  const scratchCanvas = document.getElementById("scratchCanvas");
  const scratchHint = document.getElementById("scratchHint");
  const scratchCtx = scratchCanvas.getContext("2d");

  const venueFullscreen = document.getElementById("venueFullscreen");

  const fireworksCanvas = document.getElementById("fireworksCanvas");
  const fireworksCtx = fireworksCanvas.getContext("2d");

  let currentLanguage = "en";
  let musicPlaying = false;
  let scratchRevealed = false;
  let scratchMoveCount = 0;
  let scratching = false;
  let scratchReady = false;

  let fireworksRunning = false;
  let fireworksStartTime = 0;
  let fireworksFrame = null;
  let particles = [];

  let venueTimer = null;

  /* ----------------------------------
     LANGUAGE SWITCH
  ---------------------------------- */

  function changeLanguage(language) {
    currentLanguage = language;

    document.documentElement.lang = language;
    document.body.classList.toggle("hindi-mode", language === "hi");

    document.querySelectorAll("[data-en][data-hi]").forEach(element => {
      // innerHTML preserves intentional line breaks in the venue reveal.
      element.innerHTML =
        language === "hi" ? element.dataset.hi : element.dataset.en;
    });

    document.querySelectorAll(".lang-btn").forEach(button => {
      const isActive = button.dataset.lang === language;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  document.querySelectorAll(".lang-btn").forEach(button => {
    button.addEventListener("click", () => {
      changeLanguage(button.dataset.lang);
    });
  });

  /* ----------------------------------
     MUSIC
  ---------------------------------- */

  function updateMusicButton() {
    musicIcon.textContent = musicPlaying ? "♫" : "♪";
    musicLabel.textContent = musicPlaying
      ? (currentLanguage === "hi" ? "संगीत रोकें" : "Pause Music")
      : (currentLanguage === "hi" ? "संगीत चलाएँ" : "Play Music");

    musicToggle.setAttribute(
      "aria-label",
      musicPlaying ? "Pause wedding music" : "Play wedding music"
    );

    musicToggle.classList.toggle("playing", musicPlaying);
  }

  async function playMusic() {
    if (!music) return;

    try {
      await music.play();
      musicPlaying = true;
    } catch (error) {
      musicPlaying = false;
      console.warn(
        "Music could not start. Check the audio file path and format.",
        error
      );
    }

    updateMusicButton();
  }

  function pauseMusic() {
    music.pause();
    musicPlaying = false;
    updateMusicButton();
  }

  musicToggle.addEventListener("click", () => {
    if (music.paused) {
      playMusic();
    } else {
      pauseMusic();
    }
  });

  music.addEventListener("play", () => {
    musicPlaying = true;
    updateMusicButton();
  });

  music.addEventListener("pause", () => {
    musicPlaying = false;
    updateMusicButton();
  });

  music.addEventListener("error", () => {
    musicPlaying = false;
    updateMusicButton();
    console.error("Audio file not found or unsupported:", music.currentSrc);
  });

  /* ----------------------------------
     COVER TO GATE
  ---------------------------------- */

  openInvitation.addEventListener("click", () => {
    cover.classList.add("screen-exit");

    // Start music directly from the user's tap.
    playMusic();

    window.setTimeout(() => {
      cover.hidden = true;
      gateScreen.hidden = false;
      gateScreen.classList.add("screen-enter");
      window.scrollTo({ top: 0, behavior: "auto" });
    }, 450);
  });

  /* ----------------------------------
     GATE OPENING
  ---------------------------------- */

  enterInvitation.addEventListener("click", () => {
    if (gateScreen.classList.contains("is-opening")) return;

    gateScreen.classList.add("is-opening");

    window.setTimeout(() => {
      gateScreen.hidden = true;
      mainInvitation.hidden = false;
      mainInvitation.classList.add("screen-enter");

      window.scrollTo({ top: 0, behavior: "auto" });

      setupScratchCanvas();
      setupScrollReveal();
    }, 1380);
  });

  /* ----------------------------------
     SCRATCH CARD SETUP
  ---------------------------------- */

  function setupScratchCanvas() {
    if (scratchReady || !scratchCanvas) return;

    const rect = scratchCanvas.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    scratchCanvas.width = Math.round(rect.width * dpr);
    scratchCanvas.height = Math.round(rect.height * dpr);

    scratchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gradient = scratchCtx.createLinearGradient(
      0, 0, rect.width, rect.height
    );

    gradient.addColorStop(0, "#d5b779");
    gradient.addColorStop(.5, "#f0dfb7");
    gradient.addColorStop(1, "#b99455");

    scratchCtx.fillStyle = gradient;
    scratchCtx.fillRect(0, 0, rect.width, rect.height);

    scratchCtx.fillStyle = "rgba(255,255,255,.30)";
    scratchCtx.font = "16px Georgia";
    scratchCtx.textAlign = "center";
    scratchCtx.textBaseline = "middle";

    scratchCtx.fillText(
      currentLanguage === "hi" ? "✧ यहाँ खुरचें ✧" : "✧ SCRATCH HERE ✧",
      rect.width / 2,
      rect.height / 2
    );

    scratchCtx.globalCompositeOperation = "source-over";
    scratchReady = true;
  }

  function getScratchPosition(event) {
    const rect = scratchCanvas.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  function scratchAt(event) {
    if (!scratching || scratchRevealed || !scratchReady) return;

    event.preventDefault();

    const position = getScratchPosition(event);

    scratchCtx.globalCompositeOperation = "destination-out";
    scratchCtx.beginPath();
    scratchCtx.arc(position.x, position.y, 25, 0, Math.PI * 2);
    scratchCtx.fill();

    scratchMoveCount++;

    if (scratchMoveCount % 6 === 0) {
      checkScratchProgress();
    }
  }

  function checkScratchProgress() {
    const width = scratchCanvas.width;
    const height = scratchCanvas.height;

    const pixels = scratchCtx.getImageData(
      0, 0, width, height
    ).data;

    let transparentPixels = 0;
    let totalPixels = 0;

    for (let i = 3; i < pixels.length; i += 4) {
      totalPixels++;

      if (pixels[i] < 80) {
        transparentPixels++;
      }
    }

    const progress = transparentPixels / totalPixels;

    if (progress > 0.38) {
      revealScratch();
    }
  }

  function revealScratch() {
    if (scratchRevealed) return;

    scratchRevealed = true;
    scratching = false;

    scratchCanvas.style.opacity = "0";
    scratchCanvas.style.pointerEvents = "none";

    scratchHint.textContent = currentLanguage === "hi"
      ? "आपके लिए ढेरों शुभकामनाएँ! ✨"
      : "A beautiful celebration awaits! ✨";

    window.setTimeout(showVenueReveal, 650);
  }

  scratchCanvas.addEventListener("pointerdown", event => {
    if (scratchRevealed || !scratchReady) return;

    scratching = true;

    if (scratchCanvas.setPointerCapture) {
      scratchCanvas.setPointerCapture(event.pointerId);
    }

    scratchAt(event);
  });

  scratchCanvas.addEventListener("pointermove", scratchAt);

  scratchCanvas.addEventListener("pointerup", () => {
    scratching = false;
  });

  scratchCanvas.addEventListener("pointercancel", () => {
    scratching = false;
  });

  /* ----------------------------------
     VENUE REVEAL
  ---------------------------------- */

  function showVenueReveal() {
    venueFullscreen.classList.add("show");
    venueFullscreen.setAttribute("aria-hidden", "false");

    startFireworks();

    if (venueTimer) {
      clearTimeout(venueTimer);
    }

    venueTimer = window.setTimeout(() => {
      venueFullscreen.classList.remove("show");
      venueFullscreen.setAttribute("aria-hidden", "true");
      venueTimer = null;
    }, 4500);
  }

  /* ----------------------------------
     FIREWORKS
  ---------------------------------- */

  function resizeFireworksCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    fireworksCanvas.width = Math.round(window.innerWidth * dpr);
    fireworksCanvas.height = Math.round(window.innerHeight * dpr);

    fireworksCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resizeFireworksCanvas);
  resizeFireworksCanvas();

  function createFirework(x, y) {
    const colors = [
      "#f6d58d",
      "#e9b95f",
      "#fff1c8",
      "#d6a0a0",
      "#ffffff"
    ];

    const color = colors[Math.floor(Math.random() * colors.length)];
    const count = 65;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = Math.random() * 4 + 1.5;

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        size: Math.random() * 2.5 + 1,
        color,
        gravity: 0.035
      });
    }
  }

  function drawFireworks(timestamp) {
    if (!fireworksRunning) return;

    const elapsed = timestamp - fireworksStartTime;

    fireworksCtx.clearRect(
      0, 0, window.innerWidth, window.innerHeight
    );

    particles.forEach(particle => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += particle.gravity;
      particle.alpha -= 0.012;

      fireworksCtx.globalAlpha = Math.max(0, particle.alpha);
      fireworksCtx.fillStyle = particle.color;

      fireworksCtx.beginPath();
      fireworksCtx.arc(
        particle.x,
        particle.y,
        particle.size,
        0,
        Math.PI * 2
      );

      fireworksCtx.fill();
    });

    fireworksCtx.globalAlpha = 1;

    particles = particles.filter(particle => particle.alpha > 0);

    if (Math.random() < 0.09) {
      createFirework(
        Math.random() * window.innerWidth,
        Math.random() * window.innerHeight * 0.65
      );
    }

    if (elapsed >= 4000) {
      stopFireworks();
      return;
    }

    fireworksFrame = requestAnimationFrame(drawFireworks);
  }

  function startFireworks() {
    stopFireworks();
    resizeFireworksCanvas();

    particles = [];
    fireworksRunning = true;
    fireworksStartTime = performance.now();

    fireworksCanvas.classList.add("active");

    createFirework(window.innerWidth * 0.25, window.innerHeight * 0.3);
    createFirework(window.innerWidth * 0.75, window.innerHeight * 0.25);
    createFirework(window.innerWidth * 0.5, window.innerHeight * 0.45);

    fireworksFrame = requestAnimationFrame(drawFireworks);
  }

  function stopFireworks() {
    fireworksRunning = false;

    if (fireworksFrame !== null) {
      cancelAnimationFrame(fireworksFrame);
      fireworksFrame = null;
    }

    particles = [];

    fireworksCtx.clearRect(
      0, 0, window.innerWidth, window.innerHeight
    );

    fireworksCanvas.classList.remove("active");
  }

  /* ----------------------------------
     SCROLL REVEAL
  ---------------------------------- */

  function setupScrollReveal() {
    const revealElements = document.querySelectorAll(
      "#mainInvitation .reveal"
    );

    if (!("IntersectionObserver" in window)) {
      revealElements.forEach(element => {
        element.classList.add("visible");
      });
      return;
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12
    });

    revealElements.forEach(element => observer.observe(element));
  }

  /* ----------------------------------
     KEEP LANGUAGE LABELS IN SYNC
  ---------------------------------- */

  document.querySelectorAll(".lang-btn").forEach(button => {
    button.addEventListener("click", () => {
      updateMusicButton();

      if (!scratchRevealed) {
        scratchHint.textContent = currentLanguage === "hi"
          ? "अपनी उंगली या माउस से खुरचें ✨"
          : "Use your finger or mouse to scratch ✨";
      }
    });
  });

  updateMusicButton();
});