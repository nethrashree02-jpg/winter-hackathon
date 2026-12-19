import { api } from "./api.js";
import {
  renderCreateEvent,
  renderMatchingResults,
  renderOrganiserDashboard,
  renderParticipantManagement,
} from "./pages/organiser.js";
import {
  renderParticipantDashboard,
  renderRecommendationsPage,
  renderRevealPage,
  renderWishPage,
} from "./pages/participant.js";
import { renderProfilePage } from "./pages/profile.js";
import {
  renderLandingPage,
  renderOrganiserLogin,
  renderOrganiserRegister,
  renderParticipantLogin,
  renderParticipantRegister,
} from "./pages/public.js";
import {
  mountChristmasWonderlandBackground,
  resolveSceneFromPath,
  setWonderlandScene,
} from "./components/ChristmasWonderlandBackground.js";
import { setAuthState, state } from "./state.js";
import { initSnowfall } from "./ui.js";

const root = document.getElementById("app");

function navigate(hashPath) {
  if (window.location.hash !== hashPath) {
    window.location.hash = hashPath;
  } else {
    route();
  }
}

function requireRole(expectedRole) {
  if (!state.authenticated) {
    navigate(expectedRole === "organiser" ? "#/organiser/login" : "#/participant/login");
    return false;
  }
  if (state.role !== expectedRole) {
    navigate(state.role === "organiser" ? "#/organiser/dashboard" : "#/participant/dashboard");
    return false;
  }
  return true;
}

function route() {
  const hash = window.location.hash || "#/";
  const path = hash.replace(/^#/, "") || "/";
  setWonderlandScene(resolveSceneFromPath(path));
  window.scrollTo({ top: 0, behavior: "instant" });

  // Public routes
  if (path === "/") return renderLandingPage(root, navigate);
  if (path === "/organiser/login") return renderOrganiserLogin(root, navigate);
  if (path === "/organiser/register") return renderOrganiserRegister(root, navigate);
  if (path === "/participant/login") return renderParticipantLogin(root, navigate);
  if (path === "/participant/register") return renderParticipantRegister(root, navigate);

  // Organiser routes
  if (path === "/organiser/dashboard") {
    if (!requireRole("organiser")) return;
    return renderOrganiserDashboard(root, navigate);
  }
  if (path === "/organiser/events/new") {
    if (!requireRole("organiser")) return;
    return renderCreateEvent(root, navigate);
  }
  let m = path.match(/^\/organiser\/events\/(\d+)\/participants$/);
  if (m) {
    if (!requireRole("organiser")) return;
    return renderParticipantManagement(root, Number(m[1]), navigate);
  }
  m = path.match(/^\/organiser\/events\/(\d+)\/matches$/);
  if (m) {
    if (!requireRole("organiser")) return;
    return renderMatchingResults(root, Number(m[1]), navigate);
  }

  // Participant routes
  if (path === "/participant/dashboard") {
    if (!requireRole("participant")) return;
    return renderParticipantDashboard(root, navigate);
  }
  if (path === "/participant/recommendations") {
    if (!requireRole("participant")) return;
    return renderRecommendationsPage(root, navigate);
  }
  if (path === "/participant/wish") {
    if (!requireRole("participant")) return;
    return renderWishPage(root, navigate);
  }
  if (path === "/participant/reveal") {
    if (!requireRole("participant")) return;
    return renderRevealPage(root, navigate);
  }

  // Shared authenticated profile route
  if (path === "/profile") {
    if (!state.authenticated) return navigate("#/");
    return renderProfilePage(root, navigate);
  }

  // Default fallback
  navigate("#/");
}

async function bootstrap() {
  const initialPath = (window.location.hash || "#/").replace(/^#/, "") || "/";
  mountChristmasWonderlandBackground(resolveSceneFromPath(initialPath));
  initSnowfall();
  try {
    const [health, me] = await Promise.all([api.health(), api.me()]);
    if (health?.integrations) state.integrations = health.integrations;
    setAuthState(me);
  } catch {
    setAuthState({ authenticated: false });
  }
  window.addEventListener("hashchange", route);
  route();
}

bootstrap();
