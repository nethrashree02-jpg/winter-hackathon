// Reusable global Midnight Luxury Christmas Wonderland background component.
// Mounted ONCE in the application shell so it never reloads across route navigation.

const STORAGE_KEY = "giftguard_reduced_motion";

const VALID_SCENES = new Set([
  "home",
  "auth",
  "organiser",
  "participant",
  "recommendations",
  "wish",
  "reveal",
  "profile",
]);

let mountedEl = null;
let currentScene = "home";
let rafId = null;
let targetX = 0;
let targetY = 0;
let smoothX = 0;
let smoothY = 0;
let scrollOffset = 0;

export function isReducedMotionActive() {
  if (document.documentElement.classList.contains("reduced-motion")) return true;
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === "1") return true;
  } catch {
    // ignore storage restrictions
  }
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

export function applyReducedMotionPreference(enabled) {
  document.documentElement.classList.toggle("reduced-motion", Boolean(enabled));
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // ignore storage restrictions
  }
  updateParallaxVars(0, 0, 0);
}

export function toggleReducedMotion() {
  const next = !document.documentElement.classList.contains("reduced-motion");
  applyReducedMotionPreference(next);
  return next;
}

export function resolveSceneFromPath(path) {
  if (path === "/") return "home";
  if (
    path === "/organiser/login" ||
    path === "/organiser/register" ||
    path === "/participant/login" ||
    path === "/participant/register"
  ) {
    return "auth";
  }
  if (path.startsWith("/organiser")) return "organiser";
  if (path === "/participant/reveal") return "reveal";
  if (path === "/participant/recommendations") return "recommendations";
  if (path === "/participant/wish") return "wish";
  if (path.startsWith("/participant")) return "participant";
  if (path === "/profile") return "profile";
  return "home";
}

function updateParallaxVars(px, py, sy) {
  if (!mountedEl) return;
  mountedEl.style.setProperty("--cw-px", `${px.toFixed(2)}px`);
  mountedEl.style.setProperty("--cw-py", `${py.toFixed(2)}px`);
  mountedEl.style.setProperty("--cw-sy", `${sy.toFixed(1)}px`);
}

function createStarField(container) {
  if (!container || container.childElementCount > 0) return;
  const isMobile = window.innerWidth < 640;
  const starCount = isMobile ? 26 : 48;
  const frag = document.createDocumentFragment();

  for (let i = 0; i < starCount; i += 1) {
    const star = document.createElement("span");
    const tint = i % 3 === 0 ? "silver" : i % 5 === 0 ? "champagne" : "";
    star.className = `cw-star ${tint}`.trim();
    const size = 1.8 + (i % 4) * 1.1;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.left = `${(i * 19.7 + 4) % 98}%`;
    star.style.top = `${(i * 13.9 + 2) % 66}%`;
    star.style.animationDuration = `${2.6 + (i % 5) * 1.1}s`;
    star.style.animationDelay = `${(i % 8) * 0.45}s`;
    frag.appendChild(star);
  }

  // Occasional shooting stars (calm, slow rhythm)
  const shooterCount = isMobile ? 1 : 2;
  for (let i = 0; i < shooterCount; i += 1) {
    const shooter = document.createElement("span");
    shooter.className = "cw-shooting-star";
    shooter.style.top = `${9 + i * 21}%`;
    shooter.style.left = `${8 + i * 32}%`;
    shooter.style.animationDelay = `${i * 7.2 + 1.5}s`;
    frag.appendChild(shooter);
  }

  container.appendChild(frag);
}

function createSnowAndGoldDust(container) {
  if (!container || container.childElementCount > 0) return;
  const isMobile = window.innerWidth < 640;
  const flakeCount = isMobile ? 18 : 34;
  const dustCount = isMobile ? 8 : 16;
  const glyphs = ["❄", "•", "·", "❅"];
  const frag = document.createDocumentFragment();

  for (let i = 0; i < flakeCount; i += 1) {
    const flake = document.createElement("span");
    const isFg = i % 5 === 0;
    flake.className = `cw-flake ${isFg ? "fg" : ""}`.trim();
    flake.textContent = glyphs[i % glyphs.length];
    flake.style.left = `${(i * 3.1 + (i % 7) * 0.7) % 100}%`;
    flake.style.fontSize = `${isFg ? 12 + (i % 4) : 7 + (i % 4) * 2}px`;
    flake.style.animationDuration = `${isFg ? 11 + (i % 5) * 1.9 : 15 + (i % 6) * 2.5}s`;
    flake.style.animationDelay = `${(i % 12) * 0.9}s`;
    frag.appendChild(flake);
  }

  for (let i = 0; i < dustCount; i += 1) {
    const dust = document.createElement("span");
    dust.className = "cw-gold-dust";
    dust.textContent = i % 2 === 0 ? "✦" : "·";
    dust.style.left = `${(i * 6.4 + 3) % 98}%`;
    dust.style.fontSize = `${i % 2 === 0 ? 9 + (i % 3) * 2 : 14}px`;
    dust.style.animationDuration = `${12 + (i % 5) * 2.6}s`;
    dust.style.animationDelay = `${(i % 9) * 1.2}s`;
    frag.appendChild(dust);
  }

  container.appendChild(frag);
}

function bindParallax() {
  if (mountedEl?.dataset.parallaxBound === "1") return;
  if (mountedEl) mountedEl.dataset.parallaxBound = "1";

  const tick = () => {
    smoothX += (targetX - smoothX) * 0.06;
    smoothY += (targetY - smoothY) * 0.06;
    updateParallaxVars(smoothX, smoothY, scrollOffset);
    if (Math.abs(targetX - smoothX) > 0.05 || Math.abs(targetY - smoothY) > 0.05) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  if (window.matchMedia?.("(pointer: fine)").matches) {
    window.addEventListener(
      "pointermove",
      (e) => {
        if (isReducedMotionActive()) return;
        const nx = e.clientX / Math.max(window.innerWidth, 1) - 0.5;
        const ny = e.clientY / Math.max(window.innerHeight, 1) - 0.5;
        targetX = nx * -16;
        targetY = ny * -12;
        if (!rafId) rafId = window.requestAnimationFrame(tick);
      },
      { passive: true }
    );
  }

  window.addEventListener(
    "scroll",
    () => {
      if (isReducedMotionActive()) return;
      scrollOffset = Math.min(window.scrollY * 0.08, 28);
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    },
    { passive: true }
  );
}

export function mountChristmasWonderlandBackground(initialScene = "home") {
  // Restore saved user reduced-motion preference before painting animations
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === "1") {
      document.documentElement.classList.add("reduced-motion");
    }
  } catch {
    // ignore
  }

  let host = document.getElementById("christmas-wonderland-bg");
  if (!host) {
    host = document.createElement("div");
    host.id = "christmas-wonderland-bg";
    document.body.prepend(host);
  }

  if (!host.dataset.mounted) {
    host.dataset.mounted = "1";
    host.setAttribute("aria-hidden", "true");
    host.className = "cw-root";
    host.innerHTML = `
      <div class="cw-photo"></div>
      <div class="cw-veil"></div>
      <div class="cw-aurora"></div>
      <div class="cw-moon-halo"></div>
      <div class="cw-vignette"></div>
      <div class="cw-stars"></div>
      <div class="cw-snow"></div>
      <div class="cw-corner-ornament cw-corner-tl"></div>
      <div class="cw-corner-ornament cw-corner-tr"></div>
      <div class="cw-corner-ornament cw-corner-bl"></div>
      <div class="cw-corner-ornament cw-corner-br"></div>
    `;
    mountedEl = host;
    createStarField(host.querySelector(".cw-stars"));
    createSnowAndGoldDust(host.querySelector(".cw-snow"));
    bindParallax();
  } else {
    mountedEl = host;
  }

  setWonderlandScene(initialScene);
  return mountedEl;
}

export function setWonderlandScene(scene) {
  const safeScene = VALID_SCENES.has(scene) ? scene : "home";
  currentScene = safeScene;
  if (mountedEl) {
    mountedEl.dataset.scene = safeScene;
  }
}

export function getWonderlandScene() {
  return currentScene;
}
