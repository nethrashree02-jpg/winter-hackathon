// Centralized REST API client using HttpOnly cookie sessions
async function request(path, options = {}) {
  const config = {
    credentials: "same-origin",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
    ...options,
  };
  if (config.body && typeof config.body !== "string") {
    config.body = JSON.stringify(config.body);
  }

  const res = await fetch(path, config);
  const contentType = res.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && data.error) ||
      `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request("/api/health"),
  validateEventCode: (code) =>
    request(`/api/events/validate-code?code=${encodeURIComponent(code)}`),
  me: () => request("/api/auth/me"),
  logout: () => request("/api/auth/logout", { method: "POST" }),

  // Organiser
  organiserRegister: (payload) =>
    request("/api/organiser/register", { method: "POST", body: payload }),
  organiserLogin: (payload) =>
    request("/api/organiser/login", { method: "POST", body: payload }),
  listEvents: () => request("/api/organiser/events"),
  createEvent: (payload) =>
    request("/api/organiser/events", { method: "POST", body: payload }),
  getEvent: (id) => request(`/api/organiser/events/${id}`),
  updateEvent: (id, payload) =>
    request(`/api/organiser/events/${id}`, { method: "PATCH", body: payload }),
  deleteEvent: (id) =>
    request(`/api/organiser/events/${id}`, { method: "DELETE" }),
  listParticipants: (id, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/organiser/events/${id}/participants${qs ? `?${qs}` : ""}`);
  },
  updateParticipantStatus: (eventId, pid, exchange_status) =>
    request(`/api/organiser/events/${eventId}/participants/${pid}`, {
      method: "PATCH",
      body: { exchange_status },
    }),
  generateMatches: (eventId, payload = {}) =>
    request(`/api/organiser/events/${eventId}/match`, {
      method: "POST",
      body: payload,
    }),
  getMatches: (eventId) => request(`/api/organiser/events/${eventId}/matches`),
  updateOrganiserProfile: (payload) =>
    request("/api/organiser/profile", { method: "PUT", body: payload }),
  changeOrganiserPassword: (payload) =>
    request("/api/organiser/password", { method: "PUT", body: payload }),

  // Participant
  participantRegister: (payload) =>
    request("/api/participant/register", { method: "POST", body: payload }),
  participantLogin: (payload) =>
    request("/api/participant/login", { method: "POST", body: payload }),
  participantDashboard: () => request("/api/participant/dashboard"),
  updateBudget: (payload) =>
    request("/api/participant/budget", { method: "PUT", body: payload }),
  getWish: () => request("/api/participant/wish"),
  submitWish: (payload) =>
    request("/api/participant/wish", { method: "POST", body: payload }),
  updateWish: (payload) =>
    request("/api/participant/wish", { method: "PUT", body: payload }),
  getReveal: () => request("/api/participant/reveal"),
  markRevealOpened: () =>
    request("/api/participant/reveal/opened", { method: "POST" }),
  updateExchangeStatus: (exchange_status) =>
    request("/api/participant/exchange-status", {
      method: "PATCH",
      body: { exchange_status },
    }),
  getRecommendations: (payload) =>
    request("/api/participant/recommendations", { method: "POST", body: payload }),
  updateParticipantProfile: (payload) =>
    request("/api/participant/profile", { method: "PUT", body: payload }),
  changeParticipantPassword: (payload) =>
    request("/api/participant/password", { method: "PUT", body: payload }),
};
