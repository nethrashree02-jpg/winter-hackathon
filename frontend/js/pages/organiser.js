import { api } from "../api.js";
import { cuteSnowmanSvg, goldenBellsSvg, miniGiftLoader } from "../art.js";
import { bindNavbar, wrapOrganiserLayout } from "../layout.js";
import { state } from "../state.js";
import {
  copyText,
  esc,
  formatDate,
  formatINR,
  icons,
  showModal,
  showToast,
  statusBadge,
} from "../ui.js";

function buildExchangeDonut(breakdown, total) {
  if (!total) {
    return `<div class="donut-ring" style="background:rgba(255,255,255,0.08);"><div class="donut-hole"><strong style="font-size:1.1rem;color:var(--pearl);">0%</strong><span class="text-xs text-muted">Ready</span></div></div>`;
  }
  const ex = breakdown.Exchanged || 0;
  const wr = breakdown.Wrapped || 0;
  const bu = breakdown.Buying || 0;
  const p1 = (ex / total) * 100;
  const p2 = p1 + (wr / total) * 100;
  const p3 = p2 + (bu / total) * 100;
  const pctDone = Math.round(((ex + wr) / total) * 100);
  const grad = `conic-gradient(#0E7A58 0% ${p1}%, #6CA4D6 ${p1}% ${p2}%, #D4AF37 ${p2}% ${p3}%, rgba(181,18,43,0.55) ${p3}% 100%)`;
  return `
    <div class="donut-ring" style="background:${grad};" role="img" aria-label="Exchange status chart">
      <div class="donut-hole">
        <strong style="font-family:var(--font-display);font-size:1.3rem;color:var(--champagne);">${pctDone}%</strong>
        <span class="text-xs text-muted">Ready</span>
      </div>
    </div>
  `;
}

export async function renderOrganiserDashboard(root, navigate) {
  root.innerHTML = wrapOrganiserLayout(
    "dashboard",
    state.selectedEventId,
    miniGiftLoader("Opening your Midnight Control Centre...")
  );
  bindNavbar(navigate);

  try {
    const { events } = await api.listEvents();
    state.eventsCache = events;
    if (!events.length) {
      root.innerHTML = wrapOrganiserLayout(
        "dashboard",
        null,
        `
        <div class="page-head">
          <div>
            <h1>Organiser Control Centre</h1>
            <p>Welcome, ${esc(state.user?.full_name)}. Launch your first Secret Santa event to begin.</p>
          </div>
          <a class="btn btn-gold" href="#/organiser/events/new">${icons.plus} Create Event</a>
        </div>
        <div class="card card-emerald text-center" style="padding:3.5rem 1.5rem;">
          ${cuteSnowmanSvg(90)}
          <h2 class="mt-2" style="font-size:1.55rem;">No Events Created Yet</h2>
          <p class="mt-1" style="max-width:460px;margin:0.5rem auto 1.5rem;color:var(--silver);">
            Create an event to auto-generate a gilded participation code, invite your guests, and orchestrate confidential Secret Santa pairings.
          </p>
          <a class="btn btn-gold btn-lg" href="#/organiser/events/new">${icons.plus} Create Secret Santa Event</a>
        </div>
        `
      );
      bindNavbar(navigate);
      return;
    }

    const activeEvent = events.find((e) => e.id === state.selectedEventId) || events[0];
    state.selectedEventId = activeEvent.id;
    const stats = activeEvent.stats;
    const wishPct = stats.total_participants
      ? Math.round((stats.wishes_submitted / stats.total_participants) * 100)
      : 0;
    const exPct = stats.total_participants
      ? Math.round((stats.exchanged_count / stats.total_participants) * 100)
      : 0;

    const optionsHtml = events
      .map(
        (ev) =>
          `<option value="${ev.id}" ${ev.id === activeEvent.id ? "selected" : ""}>${esc(ev.name)} (${esc(ev.event_code)})</option>`
      )
      .join("");

    const detail = await api.getEvent(activeEvent.id);
    const activityHtml = (detail.activity || [])
      .slice(0, 6)
      .map(
        (a) => `
          <div class="flex items-center justify-between gap-2" style="padding:0.68rem 0;border-bottom:1px solid rgba(255,255,255,0.08);">
            <div>
              <div class="text-sm font-semibold" style="color:var(--pearl);">${esc(a.action.replaceAll("_", " "))}</div>
              <div class="text-xs text-muted">${esc(a.details)}</div>
            </div>
            <span class="text-xs" style="color:var(--champagne);">${esc(formatDate(a.created_at))}</span>
          </div>
        `
      )
      .join("") || `<p class="text-sm text-muted">No recent activity yet.</p>`;

    root.innerHTML = wrapOrganiserLayout(
      "dashboard",
      activeEvent.id,
      `
      <div class="page-head">
        <div>
          <span class="eyebrow"><span class="pulse-dot"></span> ${activeEvent.matching_completed ? "Matching Live" : "Awaiting Matches"}</span>
          <h1 class="mt-2">${esc(activeEvent.name)}</h1>
          <p>${esc(activeEvent.organisation)} &middot; Event Date: ${formatDate(activeEvent.event_date)} &middot; Budget: ${formatINR(activeEvent.min_budget)}–${formatINR(activeEvent.max_budget)}</p>
        </div>
        <div class="flex gap-2 flex-wrap">
          <select class="form-select" id="event-switcher" style="width:auto;min-width:225px;" aria-label="Switch event">${optionsHtml}</select>
          <a class="btn btn-primary" href="#/organiser/events/new">${icons.plus} New Event</a>
        </div>
      </div>

      <div class="card card-burgundy mb-3 flex items-center justify-between flex-wrap gap-3">
        <div>
          <div class="text-xs font-bold" style="color:var(--champagne);text-transform:uppercase;letter-spacing:0.1em;">Unique Event Participation Code</div>
          <div class="flex items-center gap-2 mt-2 flex-wrap">
            <span class="event-code-pill">${esc(activeEvent.event_code)}</span>
            <button class="btn btn-outline btn-sm" id="copy-event-code">${icons.copy} Copy Code</button>
          </div>
          <div class="text-xs mt-1" style="color:var(--silver);">Share this code so participants join via the separate Participant Portal.</div>
        </div>
        <div class="flex gap-2 flex-wrap">
          <button class="btn btn-outline btn-sm" id="toggle-wish-lock">
            ${icons.lock} ${activeEvent.wishes_locked ? "Unlock Wishes" : "Lock Wishes"}
          </button>
          <button class="btn btn-gold" id="run-match-btn">
            ${icons.shuffle} ${activeEvent.matching_completed ? "Re-run Matches" : "Generate Secret Santa Matches"}
          </button>
        </div>
      </div>

      <div class="grid-4 mb-3">
        <div class="kpi-card">
          <div class="kpi-label">Total Participants</div>
          <div class="kpi-value">${stats.total_participants}</div>
          <div class="kpi-sub">${stats.registered_participants} Registered</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Wishes Submitted</div>
          <div class="kpi-value">${stats.wishes_submitted} / ${stats.total_participants}</div>
          <div class="progress-track mt-2"><div class="progress-fill" style="width:${wishPct}%;"></div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Matching Status</div>
          <div class="kpi-value" style="font-size:1.45rem;margin-top:0.5rem;">
            ${activeEvent.matching_completed ? "Completed" : "Pending"}
          </div>
          <div class="kpi-sub">${stats.matches_count} confidential pairs</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Gifts Exchanged</div>
          <div class="kpi-value">${stats.exchanged_count} / ${stats.total_participants}</div>
          <div class="progress-track mt-2"><div class="progress-fill" style="width:${exPct}%;"></div></div>
        </div>
      </div>

      <div class="card card-emerald mb-3">
        <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div class="flex items-center gap-2">
            ${goldenBellsSvg(34)}
            <div>
              <h3 style="font-size:1.12rem;">Christmas Event Timeline</h3>
              <div class="text-xs text-muted">Exchange deadline: ${formatDate(activeEvent.exchange_deadline)} &middot; Event day: ${formatDate(activeEvent.event_date)}</div>
            </div>
          </div>
          <span class="badge ${activeEvent.matching_completed ? "badge-success" : "badge-gold"}">${activeEvent.matching_completed ? "Matches Live" : "Preparing"}</span>
        </div>
        <div class="event-timeline">
          <div class="timeline-step done">
            <div class="timeline-dot">✓</div>
            <div class="text-sm font-semibold">Event Created</div>
            <div class="text-xs text-muted mt-1">Code ${esc(activeEvent.event_code)} live</div>
          </div>
          <div class="timeline-step ${stats.total_participants >= 2 && stats.wishes_submitted === stats.total_participants ? "done" : "active"}">
            <div class="timeline-dot">${stats.total_participants >= 2 && stats.wishes_submitted === stats.total_participants ? "✓" : "2"}</div>
            <div class="text-sm font-semibold">Wishes Collected</div>
            <div class="text-xs text-muted mt-1">${stats.wishes_submitted}/${stats.total_participants} submitted ${activeEvent.wishes_locked ? "(Locked)" : ""}</div>
          </div>
          <div class="timeline-step ${activeEvent.matching_completed ? "done" : stats.total_participants >= 2 ? "active" : ""}">
            <div class="timeline-dot">${activeEvent.matching_completed ? "✓" : "3"}</div>
            <div class="text-sm font-semibold">Secret Matching</div>
            <div class="text-xs text-muted mt-1">${activeEvent.matching_completed ? `${stats.matches_count} pairs sealed` : "Ready to generate"}</div>
          </div>
          <div class="timeline-step ${stats.total_participants > 0 && stats.exchanged_count === stats.total_participants ? "done" : activeEvent.matching_completed ? "active" : ""}">
            <div class="timeline-dot">${stats.total_participants > 0 && stats.exchanged_count === stats.total_participants ? "✓" : "4"}</div>
            <div class="text-sm font-semibold">Gift Exchange</div>
            <div class="text-xs text-muted mt-1">${stats.exchanged_count}/${stats.total_participants} exchanged</div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card card-emerald">
          <div class="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h3 style="font-size:1.18rem;">Gift Exchange Overview</h3>
            <a class="btn btn-outline btn-sm" href="/api/organiser/events/${activeEvent.id}/export">Export CSV</a>
          </div>
          <div class="donut-wrap">
            ${buildExchangeDonut(stats.exchange_breakdown, stats.total_participants)}
            <div style="flex:1;min-width:170px;display:flex;flex-direction:column;gap:0.55rem;" class="text-sm">
              <div class="flex justify-between"><span style="color:#FF9EAA;">● Pending</span><strong>${stats.exchange_breakdown.Pending}</strong></div>
              <div class="flex justify-between"><span style="color:#F1D99A;">● Buying</span><strong>${stats.exchange_breakdown.Buying}</strong></div>
              <div class="flex justify-between"><span style="color:#9CC8F0;">● Wrapped</span><strong>${stats.exchange_breakdown.Wrapped}</strong></div>
              <div class="flex justify-between"><span style="color:#6CE6B7;">● Exchanged</span><strong>${stats.exchange_breakdown.Exchanged}</strong></div>
            </div>
          </div>
          <div class="flex gap-2 flex-wrap mt-3">
            <a class="btn btn-gold btn-sm" href="#/organiser/events/${activeEvent.id}/participants">${icons.users} Manage Participants</a>
            <a class="btn btn-outline btn-sm" href="#/organiser/events/${activeEvent.id}/matches">${icons.shuffle} View Matches</a>
          </div>
        </div>
        <div class="card">
          <h3 style="font-size:1.18rem;" class="mb-2">Recent Activity</h3>
          ${activityHtml}
        </div>
      </div>
      `
    );
    bindNavbar(navigate);

    document.getElementById("event-switcher")?.addEventListener("change", (e) => {
      state.selectedEventId = Number(e.target.value);
      renderOrganiserDashboard(root, navigate);
    });

    document.getElementById("copy-event-code")?.addEventListener("click", () => {
      copyText(activeEvent.event_code, "Event code copied");
    });

    document.getElementById("toggle-wish-lock")?.addEventListener("click", async () => {
      try {
        await api.updateEvent(activeEvent.id, { wishes_locked: !activeEvent.wishes_locked });
        showToast(activeEvent.wishes_locked ? "Wish submissions unlocked." : "Wish submissions locked.");
        renderOrganiserDashboard(root, navigate);
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    document.getElementById("run-match-btn")?.addEventListener("click", () => {
      if (stats.total_participants < 2) {
        showToast("At least 2 registered participants are needed to generate matches.", "error");
        return;
      }
      showModal({
        title: activeEvent.matching_completed ? "Regenerate Secret Santa Matches?" : "Generate Secret Santa Matches?",
        bodyHtml: activeEvent.matching_completed
          ? "This will reshuffle all confidential pairings, reset reveal flags, and lock wish submissions."
          : `Assign <strong>${stats.total_participants}</strong> participants into a secure, random 1-to-1 Secret Santa cycle with zero self-matches. Wishes will also be locked.`,
        confirmLabel: activeEvent.matching_completed ? "Yes, Reshuffle" : "Generate Matches",
        onConfirm: async () => {
          try {
            await api.generateMatches(activeEvent.id, {
              regenerate: activeEvent.matching_completed,
              lock_wishes: true,
            });
            showToast("Secret Santa matches generated securely!");
            navigate(`#/organiser/events/${activeEvent.id}/matches`);
          } catch (err) {
            showToast(err.message, "error");
          }
        },
      });
    });
  } catch (err) {
    root.innerHTML = wrapOrganiserLayout("dashboard", null, `<div class="alert alert-error">${esc(err.message)}</div>`);
    bindNavbar(navigate);
  }
}

export function renderCreateEvent(root, navigate) {
  const today = new Date();
  const plus5 = new Date(today.getTime() + 5 * 86400000).toISOString().slice(0, 10);
  const plus7 = new Date(today.getTime() + 7 * 86400000).toISOString().slice(0, 10);

  root.innerHTML = wrapOrganiserLayout(
    "create",
    state.selectedEventId,
    `
    <div class="page-head">
      <div>
        <span class="eyebrow">${icons.plus} New Celebration</span>
        <h1 class="mt-2">Create Secret Santa Event</h1>
        <p>A unique participation code (e.g. GIFT-XMAS-4829) is generated automatically on save.</p>
      </div>
      <a class="btn btn-outline" href="#/organiser/dashboard">Back to Control Centre</a>
    </div>
    <div class="card" style="max-width:780px;">
      <div id="create-ev-err"></div>
      <form id="create-ev-form" novalidate>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ev-name">Event Name</label>
            <input class="form-input" id="ev-name" type="text" required placeholder="e.g. Midnight Gala Secret Santa 2026" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ev-org">Organisation / College Name</label>
            <input class="form-input" id="ev-org" type="text" required placeholder="e.g. National Institute of Technology" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ev-date">Event Date</label>
            <input class="form-input" id="ev-date" type="date" required value="${plus7}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ev-deadline">Gift Exchange Deadline</label>
            <input class="form-input" id="ev-deadline" type="date" required value="${plus5}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ev-min">Minimum Budget (₹)</label>
            <input class="form-input" id="ev-min" type="number" min="50" required value="300" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ev-max">Maximum Budget (₹)</label>
            <input class="form-input" id="ev-max" type="number" min="50" required value="700" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="ev-desc">Event Description & Guidelines</label>
          <textarea class="form-textarea" id="ev-desc" placeholder="Share venue details, wrapping rules, or reminders to write only festive aliases on gift tags..."></textarea>
        </div>
        <div class="flex gap-2 flex-wrap">
          <button class="btn btn-gold" id="create-ev-btn" type="submit">${icons.gift} Create Event & Generate Code</button>
          <a class="btn btn-outline" href="#/organiser/dashboard">Cancel</a>
        </div>
      </form>
    </div>
    `
  );
  bindNavbar(navigate);

  document.getElementById("create-ev-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errBox = document.getElementById("create-ev-err");
    const btn = document.getElementById("create-ev-btn");
    errBox.innerHTML = "";
    const payload = {
      name: document.getElementById("ev-name").value.trim(),
      organisation: document.getElementById("ev-org").value.trim(),
      event_date: document.getElementById("ev-date").value,
      exchange_deadline: document.getElementById("ev-deadline").value,
      min_budget: Number(document.getElementById("ev-min").value),
      max_budget: Number(document.getElementById("ev-max").value),
      description: document.getElementById("ev-desc").value.trim(),
    };
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Creating...`;
    try {
      const res = await api.createEvent(payload);
      state.selectedEventId = res.event.id;
      showToast(`Event created! Code: ${res.event.event_code}`);
      navigate("#/organiser/dashboard");
    } catch (err) {
      errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = `${icons.gift} Create Event & Generate Code`;
    }
  });
}

export async function renderParticipantManagement(root, eventId, navigate) {
  state.selectedEventId = eventId;
  root.innerHTML = wrapOrganiserLayout("participants", eventId, miniGiftLoader("Loading participant roster..."));
  bindNavbar(navigate);

  const loadTable = async (filters = {}) => {
    const { event, participants } = await api.listParticipants(eventId, filters);
    const rowsHtml = participants.length
      ? participants
          .map(
            (p) => `
            <tr>
              <td>
                <div class="font-semibold">${esc(p.full_name)}</div>
                <div class="text-xs text-muted">ID: ${esc(p.org_id)} &middot; ${esc(p.phone)}</div>
              </td>
              <td>
                <div class="flex items-center gap-2">
                  <span class="alias-avatar" style="background:${esc(p.avatar_color)};color:#fff;width:36px;height:36px;font-size:1.1rem;">${esc(p.avatar_emoji)}</span>
                  <div>
                    <div class="font-semibold" style="color:var(--champagne);">${esc(p.anonymous_name)}</div>
                    <div class="text-xs text-muted">Budget: ${p.budget ? formatINR(p.budget) : "Not set"}</div>
                  </div>
                </div>
              </td>
              <td>
                ${statusBadge(p.wish_status)}
                ${p.wish ? `<div class="text-xs text-muted mt-1" style="max-width:210px;">${esc(p.wish.description.slice(0, 75))}${p.wish.description.length > 75 ? "..." : ""}</div>` : ""}
                ${p.wish?.image_url ? `<a href="${esc(p.wish.image_url)}" target="_blank" rel="noopener" class="text-xs" style="color:#6CE6B7;font-weight:600;">View Image</a>` : ""}
              </td>
              <td>
                ${p.assigned_to ? `<div class="text-sm font-semibold">${esc(p.assigned_to.avatar_emoji)} ${esc(p.assigned_to.anonymous_name)}</div><div class="text-xs text-muted">(${esc(p.assigned_to.real_name)})</div>` : `<span class="text-xs text-muted">Not matched</span>`}
              </td>
              <td>
                <select class="form-select status-select" data-pid="${p.id}" style="padding:0.42rem 0.62rem;font-size:0.84rem;">
                  ${["Pending", "Buying", "Wrapped", "Exchanged"]
                    .map((s) => `<option value="${s}" ${p.exchange_status === s ? "selected" : ""}>${s}</option>`)
                    .join("")}
                </select>
              </td>
            </tr>
          `
          )
          .join("")
      : `<tr><td colspan="5" class="text-center text-muted" style="padding:2.5rem;">No participants match your current filters.</td></tr>`;

    root.innerHTML = wrapOrganiserLayout(
      "participants",
      eventId,
      `
      <div class="page-head">
        <div>
          <span class="eyebrow">${icons.users} Organiser-Only View</span>
          <h1 class="mt-2">Participant Management</h1>
          <p>${esc(event.name)} &middot; Code: <strong style="color:var(--champagne);">${esc(event.event_code)}</strong> &middot; Real identities are visible strictly to you.</p>
        </div>
        <div class="flex gap-2 flex-wrap">
          <a class="btn btn-outline btn-sm" href="/api/organiser/events/${eventId}/export">Export CSV</a>
          <a class="btn btn-gold btn-sm" href="#/organiser/events/${eventId}/matches">${icons.shuffle} Matching Results</a>
        </div>
      </div>

      <div class="card">
        <div class="filter-bar">
          <input class="form-input" id="pm-search" type="search" placeholder="Search by real name, org ID, phone, or festive alias..." value="${esc(filters.search || "")}" />
          <select class="form-select" id="pm-wish-filter">
            <option value="All">All Wishes</option>
            <option value="Submitted" ${filters.wish_status === "Submitted" ? "selected" : ""}>Wish Submitted</option>
            <option value="Pending" ${filters.wish_status === "Pending" ? "selected" : ""}>Wish Pending</option>
          </select>
          <select class="form-select" id="pm-ex-filter">
            <option value="All">All Exchange Status</option>
            ${["Pending", "Buying", "Wrapped", "Exchanged"]
              .map((s) => `<option value="${s}" ${filters.exchange_status === s ? "selected" : ""}>${s}</option>`)
              .join("")}
          </select>
          <button class="btn btn-primary btn-sm" id="pm-apply-btn">Filter</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Real Identity (Private)</th>
                <th>AI Secret Alias</th>
                <th>One Wish</th>
                <th>Assigned Recipient</th>
                <th>Exchange Progress</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
      `
    );
    bindNavbar(navigate);

    const applyFilters = () => {
      loadTable({
        search: document.getElementById("pm-search").value.trim(),
        wish_status: document.getElementById("pm-wish-filter").value,
        exchange_status: document.getElementById("pm-ex-filter").value,
      }).catch((err) => showToast(err.message, "error"));
    };

    document.getElementById("pm-apply-btn")?.addEventListener("click", applyFilters);
    document.getElementById("pm-search")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") applyFilters();
    });
    document.getElementById("pm-wish-filter")?.addEventListener("change", applyFilters);
    document.getElementById("pm-ex-filter")?.addEventListener("change", applyFilters);

    root.querySelectorAll(".status-select").forEach((sel) => {
      sel.addEventListener("change", async (e) => {
        const pid = Number(e.target.dataset.pid);
        try {
          await api.updateParticipantStatus(eventId, pid, e.target.value);
          showToast(`Status updated to ${e.target.value}`);
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    });
  };

  try {
    await loadTable();
  } catch (err) {
    root.innerHTML = wrapOrganiserLayout("participants", eventId, `<div class="alert alert-error">${esc(err.message)}</div>`);
    bindNavbar(navigate);
  }
}

export async function renderMatchingResults(root, eventId, navigate) {
  state.selectedEventId = eventId;
  root.innerHTML = wrapOrganiserLayout("matches", eventId, miniGiftLoader("Unlocking confidential pairings..."));
  bindNavbar(navigate);

  try {
    const { event, matches } = await api.getMatches(eventId);
    const hasMatches = matches.length > 0;
    const rowsHtml = matches
      .map(
        (m) => `
        <tr>
          <td>
            <div class="font-semibold">${esc(m.giver.full_name)}</div>
            <div class="text-xs" style="color:var(--champagne);">${esc(m.giver.avatar_emoji)} ${esc(m.giver.anonymous_name)} &middot; <span class="text-muted">ID: ${esc(m.giver.org_id)}</span></div>
          </td>
          <td style="text-align:center;color:var(--champagne);font-weight:700;">→ gifts →</td>
          <td>
            <div class="font-semibold">${esc(m.receiver.full_name)}</div>
            <div class="text-xs" style="color:var(--champagne);">${esc(m.receiver.avatar_emoji)} ${esc(m.receiver.anonymous_name)} &middot; <span class="text-muted">ID: ${esc(m.receiver.org_id)}</span></div>
          </td>
          <td>
            <div class="text-xs" style="color:var(--silver);">${m.receiver.wish ? esc(m.receiver.wish.slice(0, 80)) : `<span class="text-muted">No wish submitted</span>`}</div>
          </td>
          <td>${statusBadge(m.exchange_status)}</td>
          <td>${m.reveal_opened ? `<span class="badge badge-success">Unwrapped</span>` : `<span class="badge badge-warn">Sealed</span>`}</td>
        </tr>
      `
      )
      .join("");

    root.innerHTML = wrapOrganiserLayout(
      "matches",
      eventId,
      `
      <div class="page-head">
        <div>
          <span class="eyebrow">${icons.lock} Confidential Organiser View</span>
          <h1 class="mt-2">Secret Santa Matching Results</h1>
          <p>${esc(event.name)} &middot; Guaranteed random derangement (zero self-matches, zero duplicates).</p>
        </div>
        <div class="flex gap-2 flex-wrap">
          <button class="btn btn-gold" id="gen-matches-btn">
            ${icons.shuffle} ${hasMatches ? "Regenerate Matches" : "Generate Secret Santa Matches"}
          </button>
          <a class="btn btn-outline" href="/api/organiser/events/${eventId}/export">Export CSV</a>
        </div>
      </div>

      ${
        hasMatches
          ? `
          <div class="alert alert-info text-sm">
            ${icons.shield} Only you (the event organiser) can see this full matching list. Participants only see their assigned recipient's anonymous nickname and wish inside the magical gift reveal.
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Secret Santa (Giver)</th>
                  <th style="width:94px;text-align:center;">Pair</th>
                  <th>Recipient (Receiver)</th>
                  <th>Recipient Wish</th>
                  <th>Gift Status</th>
                  <th>Reveal</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
          `
          : `
          <div class="card card-emerald text-center" style="padding:3.5rem 1.5rem;">
            <div style="font-size:2.6rem;">🎁</div>
            <h2 class="mt-2" style="font-size:1.55rem;">Matches Not Generated Yet</h2>
            <p class="mt-1" style="max-width:460px;margin:0.5rem auto 1.5rem;color:var(--silver);">
              You have <strong>${event.stats.total_participants}</strong> registered participants (${event.stats.wishes_submitted} wishes submitted).
              Generate matches whenever everyone is ready to unwrap!
            </p>
            <button class="btn btn-gold btn-lg" id="gen-matches-empty">${icons.shuffle} Generate Secret Santa Matches</button>
          </div>
          `
      }
      `
    );
    bindNavbar(navigate);

    const triggerMatch = () => {
      if (event.stats.total_participants < 2) {
        showToast("At least 2 participants are required before matching.", "error");
        return;
      }
      showModal({
        title: hasMatches ? "Regenerate All Matches?" : "Generate Secret Santa Matches?",
        bodyHtml: hasMatches
          ? "Existing pairings will be replaced with a fresh random cycle and participant reveal states will reset."
          : `Randomly match all <strong>${event.stats.total_participants}</strong> participants with zero self-matches and lock wish submissions?`,
        confirmLabel: hasMatches ? "Regenerate" : "Generate Matches",
        onConfirm: async () => {
          try {
            const res = await api.generateMatches(eventId, {
              regenerate: hasMatches,
              lock_wishes: true,
            });
            showToast(`Successfully generated ${res.pairs_count} confidential pairs!`);
            renderMatchingResults(root, eventId, navigate);
          } catch (err) {
            showToast(err.message, "error");
          }
        },
      });
    };

    document.getElementById("gen-matches-btn")?.addEventListener("click", triggerMatch);
    document.getElementById("gen-matches-empty")?.addEventListener("click", triggerMatch);
  } catch (err) {
    root.innerHTML = wrapOrganiserLayout("matches", eventId, `<div class="alert alert-error">${esc(err.message)}</div>`);
    bindNavbar(navigate);
  }
}
