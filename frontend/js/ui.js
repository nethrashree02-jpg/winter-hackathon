// Reusable UI helpers: escaping, atmospheric layers, confetti, cursor sparkles, icons, toasts, modals
export function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return "₹" + num.toLocaleString("en-IN");
}

export function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr);
  if (Number.isNaN(d.getTime())) return esc(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function statusBadge(status) {
  const map = {
    Submitted: "badge-success",
    Exchanged: "badge-success",
    Wrapped: "badge-info",
    Buying: "badge-gold",
    Pending: "badge-warn",
    Registered: "badge-emerald",
    Matched: "badge-gold",
    Completed: "badge-success",
  };
  return `<span class="badge ${map[status] || "badge-emerald"}">${esc(status)}</span>`;
}

export function showToast(message, type = "success") {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast ${type === "error" ? "toast-error" : "toast-success"}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.25s ease";
    setTimeout(() => el.remove(), 260);
  }, 3600);
}

export function showModal({ title, bodyHtml, confirmLabel = "Confirm", cancelLabel = "Cancel", onConfirm }) {
  const root = document.getElementById("modal-root");
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" id="active-modal">
      <div class="modal-panel" role="dialog" aria-modal="true">
        <h3 style="font-size:1.35rem;">${esc(title)}</h3>
        <div class="mt-2 text-muted text-sm">${bodyHtml}</div>
        <div class="flex gap-2 justify-between mt-4">
          <button type="button" class="btn btn-outline" id="modal-cancel">${esc(cancelLabel)}</button>
          ${onConfirm ? `<button type="button" class="btn btn-gold" id="modal-confirm">${esc(confirmLabel)}</button>` : ""}
        </div>
      </div>
    </div>
  `;
  const close = () => {
    root.innerHTML = "";
  };
  root.querySelector("#modal-cancel")?.addEventListener("click", close);
  root.querySelector("#active-modal")?.addEventListener("click", (e) => {
    if (e.target.id === "active-modal") close();
  });
  root.querySelector("#modal-confirm")?.addEventListener("click", async () => {
    close();
    if (onConfirm) await onConfirm();
  });
}

export function initSnowfall() {
  // Background stars, aurora, snowfall, and gold dust are owned globally by
  // <ChristmasWonderlandBackground /> so they never reload across page routes.
  // Here we attach only the subtle desktop golden sparkle cursor trail.
  const sparkleLayer = document.getElementById("cursor-sparkle-layer");
  if (
    sparkleLayer &&
    window.matchMedia?.("(pointer: fine)").matches &&
    !sparkleLayer.dataset.bound
  ) {
    sparkleLayer.dataset.bound = "1";
    let lastTime = 0;
    window.addEventListener("pointermove", (e) => {
      if (
        document.documentElement.classList.contains("reduced-motion") ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      const now = performance.now();
      if (now - lastTime < 55) return;
      lastTime = now;
      if (sparkleLayer.childElementCount > 18) return;
      const star = document.createElement("span");
      star.className = "cursor-sparkle";
      star.textContent = Math.random() > 0.45 ? "✦" : "•";
      star.style.left = `${e.clientX}px`;
      star.style.top = `${e.clientY}px`;
      sparkleLayer.appendChild(star);
      setTimeout(() => star.remove(), 680);
    });
  }
}

export function launchGoldenConfetti(count = 46) {
  const layer = document.getElementById("confetti-layer");
  if (!layer) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const palette = ["#F1D99A", "#D4AF37", "#B5122B", "#F8F4EA", "#0E7A58", "#C9D3DF"];
  for (let i = 0; i < count; i += 1) {
    const p = document.createElement("span");
    p.className = "confetti-piece";
    const w = 6 + Math.random() * 6;
    const h = 8 + Math.random() * 10;
    p.style.width = `${w}px`;
    p.style.height = `${h}px`;
    p.style.left = `${10 + Math.random() * 80}%`;
    p.style.background = palette[i % palette.length];
    p.style.boxShadow = i % 3 === 0 ? "0 0 8px rgba(241,217,154,0.8)" : "none";
    p.style.setProperty("--drift", `${(Math.random() - 0.5) * 140}px`);
    p.style.animationDuration = `${2.6 + Math.random() * 2.2}s`;
    p.style.animationDelay = `${Math.random() * 0.6}s`;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 5400);
  }
}

export function copyText(text, label = "Copied") {
  navigator.clipboard?.writeText(text).then(
    () => showToast(`${label}: ${text}`, "success"),
    () => showToast("Copy failed—please copy manually.", "error")
  );
}

// Clean minimal inline SVG icons
export const icons = {
  gift: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>`,
  shield: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 5v6c0 5.5 3.4 9.7 8 11 4.6-1.3 8-5.5 8-11V5l-8-3z"/><path d="m9 12 2 2 4-4"/></svg>`,
  sparkle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3Z"/></svg>`,
  mask: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`,
  shuffle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`,
  chart: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  home: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
  settings: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  heart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>`,
  logout: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  lock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  copy: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
};
