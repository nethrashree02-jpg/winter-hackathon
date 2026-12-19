// Lightweight in-memory application state (never stores sensitive match data in localStorage)
export const state = {
  authenticated: false,
  role: null,
  user: null,
  integrations: {
    ai_mode: "demo",
    ai_label: "Demo Mode (Sample AI Engine)",
    db_backend: "sqlite",
  },
  selectedEventId: null,
  eventsCache: [],
};

export function setAuthState(data) {
  state.authenticated = Boolean(data && data.authenticated);
  state.role = data?.role || null;
  state.user = data?.user || null;
  if (data?.integrations) {
    state.integrations = data.integrations;
  }
  if (!state.authenticated) {
    state.selectedEventId = null;
    state.eventsCache = [];
  }
}
