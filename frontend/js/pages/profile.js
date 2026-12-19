import { api } from "../api.js";
import { bindNavbar, wrapOrganiserLayout, wrapParticipantLayout } from "../layout.js";
import { state } from "../state.js";
import { esc, icons, showToast } from "../ui.js";

export async function renderProfilePage(root, navigate) {
  const isOrg = state.role === "organiser";
  const wrap = (html) =>
    isOrg
      ? wrapOrganiserLayout("profile", state.selectedEventId, html)
      : wrapParticipantLayout("profile", html);

  const user = state.user || {};
  const integ = state.integrations || {};

  const body = `
    <div class="page-head">
      <div>
        <span class="eyebrow">${icons.settings} Account & Security</span>
        <h1 class="mt-2">Profile & Settings</h1>
        <p>${isOrg ? "Manage your organiser account details, password, and cloud integration status." : "Manage your personal details, gift budget, preferences, and account security."}</p>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 style="font-size:1.22rem;" class="mb-2">${isOrg ? "Organiser Profile" : "Participant Profile"}</h3>
        ${
          !isOrg
            ? `<div class="alert alert-info text-sm">
                 ${esc(user.avatar_emoji || "🎁")} Festive Anonymous Alias: <strong style="color:var(--champagne);">${esc(user.anonymous_name)}</strong>
               </div>`
            : ""
        }
        <div id="prof-msg"></div>
        <form id="profile-form">
          <div class="form-group">
            <label class="form-label" for="prof-name">Full Name</label>
            <input class="form-input" id="prof-name" type="text" required value="${esc(user.full_name || "")}" />
          </div>
          ${
            isOrg
              ? `<div class="form-group">
                   <label class="form-label">Email Address</label>
                   <input class="form-input" type="email" value="${esc(user.email || "")}" disabled />
                 </div>`
              : `<div class="form-group">
                   <label class="form-label">College / Org ID</label>
                   <input class="form-input" type="text" value="${esc(user.org_id || "")}" disabled />
                 </div>`
          }
          <div class="form-group">
            <label class="form-label" for="prof-phone">Phone Number</label>
            <input class="form-input" id="prof-phone" type="tel" required value="${esc(user.phone || "")}" />
          </div>
          ${
            !isOrg
              ? `<div class="form-row">
                   <div class="form-group">
                     <label class="form-label" for="prof-budget">Gift Budget (₹)</label>
                     <input class="form-input" id="prof-budget" type="number" min="100" max="100000" value="${esc(user.budget || 500)}" />
                   </div>
                   <div class="form-group">
                     <label class="form-label" for="prof-prefs">Interests</label>
                     <input class="form-input" id="prof-prefs" type="text" value="${esc(user.preferences || "")}" />
                   </div>
                 </div>`
              : ""
          }
          <button class="btn btn-gold" type="submit" id="prof-save-btn">Save Profile</button>
        </form>
      </div>

      <div style="display:flex;flex-direction:column;gap:1.25rem;">
        <div class="card card-burgundy">
          <h3 style="font-size:1.22rem;" class="mb-2">Change Password</h3>
          <div id="pw-msg"></div>
          <form id="pw-form">
            <div class="form-group">
              <label class="form-label" for="cur-pw">Current Password</label>
              <input class="form-input" id="cur-pw" type="password" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="new-pw">New Password</label>
              <input class="form-input" id="new-pw" type="password" required placeholder="Min. 8 chars with letter & number" />
            </div>
            <button class="btn btn-outline" type="submit" id="pw-save-btn">${icons.lock} Update Password</button>
          </form>
        </div>

        <div class="card card-emerald">
          <h3 style="font-size:1.15rem;" class="mb-2">Platform & Cloud Status</h3>
          <div class="text-sm" style="display:flex;flex-direction:column;gap:0.48rem;color:var(--silver);">
            <div>AI Engine: <strong style="color:var(--champagne);">${esc(integ.ai_label || "Demo Mode")}</strong></div>
            <div>Database Backend: <strong style="color:var(--champagne);">${esc((integ.db_backend || "sqlite").toUpperCase())}</strong></div>
            <div>AWS Region: <strong style="color:var(--champagne);">${esc(integ.aws_region || "ap-south-1")}</strong></div>
            <div>Cognito Federation: <strong style="color:var(--pearl);">${integ.cognito_configured ? "Configured" : "Local PBKDF2 Auth"}</strong></div>
          </div>
        </div>
      </div>
    </div>
  `;

  root.innerHTML = wrap(body);
  bindNavbar(navigate);

  document.getElementById("profile-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("prof-msg");
    msg.innerHTML = "";
    const payload = {
      full_name: document.getElementById("prof-name").value.trim(),
      phone: document.getElementById("prof-phone").value.trim(),
    };
    if (!isOrg) {
      payload.budget = Number(document.getElementById("prof-budget").value);
      payload.preferences = document.getElementById("prof-prefs").value.trim();
    }
    try {
      const res = isOrg
        ? await api.updateOrganiserProfile(payload)
        : await api.updateParticipantProfile(payload);
      state.user = { ...state.user, ...res.user };
      showToast("Profile updated successfully!");
      msg.innerHTML = `<div class="alert alert-success text-xs">Saved!</div>`;
    } catch (err) {
      msg.innerHTML = `<div class="alert alert-error text-xs">${esc(err.message)}</div>`;
    }
  });

  document.getElementById("pw-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("pw-msg");
    msg.innerHTML = "";
    const payload = {
      current_password: document.getElementById("cur-pw").value,
      new_password: document.getElementById("new-pw").value,
    };
    try {
      if (isOrg) {
        await api.changeOrganiserPassword(payload);
      } else {
        await api.changeParticipantPassword(payload);
      }
      document.getElementById("cur-pw").value = "";
      document.getElementById("new-pw").value = "";
      showToast("Password updated and old sessions revoked.");
      msg.innerHTML = `<div class="alert alert-success text-xs">Password updated securely.</div>`;
    } catch (err) {
      msg.innerHTML = `<div class="alert alert-error text-xs">${esc(err.message)}</div>`;
    }
  });
}
