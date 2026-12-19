import { api } from "./api.js";
import { fairyLightsBar } from "./art.js";
import { isReducedMotionActive, toggleReducedMotion } from "./components/ChristmasWonderlandBackground.js";
import { setAuthState, state } from "./state.js";
import { esc, icons, showToast } from "./ui.js";

export function renderNavbar() {
  const rightLinks = state.authenticated
    ? state.role === "organiser"
      ? `
        <a class="nav-link" href="#/organiser/dashboard">Control Centre</a>
        <a class="nav-link" href="#/profile">${esc(state.user?.full_name?.split(" ")[0] || "Account")}</a>
        <button class="btn btn-outline btn-sm" id="nav-logout-btn">${icons.logout} Sign Out</button>
      `
      : `
        <a class="nav-link" href="#/participant/dashboard">My Exchange</a>
        <a class="nav-link" href="#/profile">${esc(state.user?.anonymous_name || "Profile")}</a>
        <button class="btn btn-outline btn-sm" id="nav-logout-btn">${icons.logout} Sign Out</button>
      `
    : `
      <a class="nav-link" href="#/">Home</a>
      <a class="nav-link" href="#/participant/login">Participant Portal</a>
      <a class="btn btn-primary btn-sm" href="#/organiser/login">Login as Organiser</a>
    `;

  const reduced = isReducedMotionActive();
  return `
    <header class="navbar">
      <div class="container navbar-inner">
        <a href="#/" class="brand">
          <span class="brand-mark">${icons.gift}</span>
          <span>GiftGuard <span class="gold">AI</span></span>
        </a>
        <nav class="nav-links" aria-label="Main navigation">
          ${rightLinks}
          <button type="button" class="motion-toggle" id="motion-toggle-btn" aria-pressed="${reduced ? "true" : "false"}" title="Toggle snowfall and decorative animations">
            ${reduced ? "❄ Motion Off" : "✦ Snow On"}
          </button>
        </nav>
      </div>
      ${fairyLightsBar()}
    </header>
  `;
}

export function bindNavbar(navigate) {
  document.getElementById("motion-toggle-btn")?.addEventListener("click", (e) => {
    const next = toggleReducedMotion();
    const btn = e.currentTarget;
    btn.setAttribute("aria-pressed", next ? "true" : "false");
    btn.textContent = next ? "❄ Motion Off" : "✦ Snow On";
    showToast(next ? "Reduced motion enabled — calm view active." : "Midnight snowfall & sparkles enabled!");
  });

  document.getElementById("nav-logout-btn")?.addEventListener("click", async () => {
    try {
      await api.logout();
    } catch {
      // clear locally either way
    }
    setAuthState({ authenticated: false });
    showToast("Signed out safely.");
    navigate("#/");
  });
}

export function renderFooter() {
  return `
    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <strong style="color:var(--pearl);font-family:var(--font-display);font-size:1.06rem;">GiftGuard <span style="color:var(--champagne);">AI</span></strong>
          <div class="text-xs mt-1" style="color:var(--muted);">Midnight Luxury Christmas &middot; Where Every Gift Holds a Secret.</div>
        </div>
        <div class="flex gap-3 flex-wrap text-xs">
          <span>AI Engine: <strong style="color:var(--champagne);">${esc(state.integrations.ai_label)}</strong></span>
          <span>Storage: <strong style="color:var(--champagne);">${esc(state.integrations.db_backend.toUpperCase())}</strong></span>
        </div>
      </div>
    </footer>
  `;
}

export function wrapOrganiserLayout(activeKey, eventId, contentHtml) {
  const eid = eventId || state.selectedEventId;
  const pLink = eid ? `#/organiser/events/${eid}/participants` : "#/organiser/dashboard";
  const mLink = eid ? `#/organiser/events/${eid}/matches` : "#/organiser/dashboard";
  return `
    ${renderNavbar()}
    <div class="dash-layout">
      <aside class="sidebar">
        <div class="sidebar-label">Organiser Control</div>
        <a class="sidebar-link ${activeKey === "dashboard" ? "active" : ""}" href="#/organiser/dashboard">${icons.home}<span>Dashboard</span></a>
        <a class="sidebar-link ${activeKey === "create" ? "active" : ""}" href="#/organiser/events/new">${icons.plus}<span>Create Event</span></a>
        <div class="sidebar-label">Active Event</div>
        <a class="sidebar-link ${activeKey === "participants" ? "active" : ""}" href="${pLink}">${icons.users}<span>Participants</span></a>
        <a class="sidebar-link ${activeKey === "matches" ? "active" : ""}" href="${mLink}">${icons.shuffle}<span>Matching Results</span></a>
        <div class="sidebar-label">Account</div>
        <a class="sidebar-link ${activeKey === "profile" ? "active" : ""}" href="#/profile">${icons.settings}<span>Profile & Settings</span></a>
      </aside>
      <main class="dash-main">${contentHtml}</main>
    </div>
  `;
}

export function wrapParticipantLayout(activeKey, contentHtml) {
  const alias = state.user?.anonymous_name || "Secret Santa";
  const emoji = state.user?.avatar_emoji || "🎁";
  return `
    ${renderNavbar()}
    <div class="dash-layout">
      <aside class="sidebar">
        <div style="padding:0.85rem;margin-bottom:0.55rem;border-radius:14px;background:linear-gradient(135deg,rgba(104,13,32,0.55),rgba(16,47,39,0.55));border:1px solid rgba(241,217,154,0.38);">
          <div class="text-xs" style="color:var(--champagne);text-transform:uppercase;letter-spacing:0.1em;font-weight:700;">Secret Identity</div>
          <div class="flex items-center gap-2 mt-1">
            <span style="font-size:1.4rem;">${esc(emoji)}</span>
            <strong style="color:var(--pearl);font-size:0.95rem;">${esc(alias)}</strong>
          </div>
        </div>
        <div class="sidebar-label">My Celebration</div>
        <a class="sidebar-link ${activeKey === "dashboard" ? "active" : ""}" href="#/participant/dashboard">${icons.home}<span>Dashboard</span></a>
        <a class="sidebar-link ${activeKey === "wish" ? "active" : ""}" href="#/participant/wish">${icons.heart}<span>My One Wish</span></a>
        <a class="sidebar-link ${activeKey === "recommendations" ? "active" : ""}" href="#/participant/recommendations">${icons.sparkle}<span>AI Gift Ideas</span></a>
        <a class="sidebar-link ${activeKey === "reveal" ? "active" : ""}" href="#/participant/reveal">${icons.gift}<span>Secret Gift Reveal</span></a>
        <div class="sidebar-label">Account</div>
        <a class="sidebar-link ${activeKey === "profile" ? "active" : ""}" href="#/profile">${icons.settings}<span>Profile & Settings</span></a>
      </aside>
      <main class="dash-main">${contentHtml}</main>
    </div>
  `;
}
