import { api } from "../api.js";
import {
  categoryArtwork,
  cutePenguinSvg,
  cuteSnowmanSvg,
  giftBox3DMarkup,
  luxuryWreathSvg,
  miniGiftLoader,
} from "../art.js";
import { bindNavbar, wrapParticipantLayout } from "../layout.js";
import { state } from "../state.js";
import {
  esc,
  formatDate,
  formatINR,
  icons,
  launchGoldenConfetti,
  showToast,
  statusBadge,
} from "../ui.js";

const GIFT_CATEGORIES = [
  "Technology",
  "Books",
  "Fashion Accessories",
  "Stationery",
  "Lifestyle",
  "Personalised Gifts",
];

function renderGiftCardsHtml(recs) {
  if (!recs || !recs.length) {
    return `<p class="text-muted text-sm">No recommendations found. Try adjusting your budget.</p>`;
  }
  return `
    <div class="grid-3">
      ${recs
        .map(
          (g) => `
          <div class="gift-card">
            ${categoryArtwork(g.category)}
            <div class="gift-card-body">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="badge ${g.in_budget !== false ? "badge-success" : "badge-gold"}">${esc(g.price_note || "In range")}</span>
                </div>
                <h3 style="font-size:1.06rem;line-height:1.32;">${esc(g.name)}</h3>
                <div class="gift-price mt-1">${formatINR(g.price)}</div>
                <p class="text-xs text-muted mt-2">${esc(g.description)}</p>
              </div>
              <div class="gift-reason mt-2">
                <strong style="color:var(--champagne);">AI Pick:</strong> ${esc(g.reason)}
              </div>
            </div>
          </div>
        `
        )
        .join("")}
    </div>
  `;
}

export async function renderParticipantDashboard(root, navigate) {
  root.innerHTML = wrapParticipantLayout("dashboard", miniGiftLoader("Entering your Christmas retreat..."));
  bindNavbar(navigate);

  try {
    const data = await api.participantDashboard();
    const { participant, event, wish, matching_completed, assigned_recipient } = data;
    state.user = { ...state.user, ...participant };
    state.integrations = data.integrations || state.integrations;

    root.innerHTML = wrapParticipantLayout(
      "dashboard",
      `
      <div class="page-head">
        <div>
          <span class="eyebrow">${icons.gift} ${esc(event.name)}</span>
          <h1 class="mt-2">Welcome, <span class="gold-text">${esc(participant.anonymous_name)}</span></h1>
          <p>${esc(event.organisation)} &middot; Event Date: ${formatDate(event.event_date)} &middot; Exchange Deadline: ${formatDate(event.exchange_deadline)}</p>
        </div>
        <a class="btn btn-gold" href="#/participant/reveal">${icons.gift} ${matching_completed ? "Unwrap Secret Gift" : "Check Reveal Status"}</a>
      </div>

      <div class="card card-burgundy mb-3 flex items-center justify-between flex-wrap gap-3">
        <div class="flex items-center gap-3">
          <div class="alias-avatar alias-avatar-lg" style="background:${esc(participant.avatar_color)};">${esc(participant.avatar_emoji)}</div>
          <div>
            <div class="text-xs" style="color:var(--champagne);text-transform:uppercase;letter-spacing:0.1em;font-weight:700;">Your Secret Identity</div>
            <h2 style="font-size:1.75rem;color:var(--pearl);">${esc(participant.anonymous_name)}</h2>
            <p class="text-xs mt-1" style="color:var(--silver);">Your real name, ID, and phone remain hidden from all other participants.</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="event-code-pill">${esc(event.event_code)}</span>
          ${luxuryWreathSvg(54)}
          ${cutePenguinSvg(62)}
        </div>
      </div>

      <div class="grid-3 mb-3">
        <div class="kpi-card">
          <div class="kpi-label">Your Gift Budget</div>
          <div class="kpi-value">${formatINR(participant.budget || event.max_budget)}</div>
          <div class="kpi-sub">Event guide: ${formatINR(event.min_budget)}–${formatINR(event.max_budget)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">One Wish Status</div>
          <div class="kpi-value" style="font-size:1.4rem;margin-top:0.5rem;">${statusBadge(wish.status)}</div>
          <div class="kpi-sub">${event.wishes_locked ? "Submissions locked by organiser" : "Editable until organiser locks"}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Assigned Recipient</div>
          ${
            matching_completed && assigned_recipient
              ? `<div class="font-bold mt-2" style="font-size:1.25rem;color:var(--champagne);">${esc(assigned_recipient.avatar_emoji)} ${esc(assigned_recipient.anonymous_name)}</div>
                 <div class="kpi-sub">Anonymous nickname only</div>`
              : `<div class="font-semibold mt-2" style="color:var(--silver);">Awaiting Organiser Matching</div>
                 <div class="kpi-sub">Your ruby gift box appears here</div>`
          }
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 style="font-size:1.2rem;">Your Midnight Actions</h3>
          <div class="mt-2" style="display:flex;flex-direction:column;gap:0.75rem;">
            <a class="btn btn-primary" href="#/participant/wish">${icons.heart} ${wish.status === "Submitted" ? "View / Edit My One Wish" : "Submit My One Wish"}</a>
            <a class="btn btn-emerald" href="#/participant/recommendations">${icons.sparkle} Explore AI Gift Ideas (₹)</a>
            <a class="btn btn-gold" href="#/participant/reveal">${icons.gift} Open Magical Gift Reveal</a>
          </div>
        </div>
        <div class="card card-emerald flex items-center gap-3">
          <div style="flex:1;">
            <h3 style="font-size:1.18rem;">Midnight Privacy Promise</h3>
            <ul class="text-sm mt-2" style="padding-left:1.15rem;margin-bottom:0;color:var(--silver);">
              <li class="mb-2">Peer real names, phones, and IDs are never sent to your browser.</li>
              <li class="mb-2">You view only your recipient's festive alias and single wish.</li>
              <li>Tag tip: Write <strong style="color:var(--champagne);">only</strong> their anonymous name on the gift!</li>
            </ul>
          </div>
          ${cuteSnowmanSvg(78)}
        </div>
      </div>
      `
    );
    bindNavbar(navigate);
  } catch (err) {
    root.innerHTML = wrapParticipantLayout("dashboard", `<div class="alert alert-error">${esc(err.message)}</div>`);
    bindNavbar(navigate);
  }
}

export async function renderRecommendationsPage(root, navigate) {
  root.innerHTML = wrapParticipantLayout("recommendations", miniGiftLoader("Curating luxury ₹ gift suggestions..."));
  bindNavbar(navigate);

  let shownIds = [];
  let currentBudget = state.user?.budget || 500;

  try {
    const dash = await api.participantDashboard();
    currentBudget = dash.participant.budget || dash.event.max_budget || 500;
    const matched = dash.matching_completed && dash.assigned_recipient;

    root.innerHTML = wrapParticipantLayout(
      "recommendations",
      `
      <div class="page-head">
        <div>
          <span class="eyebrow">${icons.sparkle} ${esc(dash.integrations.ai_label)}</span>
          <h1 class="mt-2">Budget & AI Gift Recommendations</h1>
          <p>${
            matched
              ? `Tailored privately for <strong style="color:var(--champagne);">${esc(dash.assigned_recipient.anonymous_name)}</strong>'s secret wish & interests.`
              : `Enter your budget in ₹ to discover curated ideas. After matching completes, AI adapts to your recipient's wish!`
          }</p>
        </div>
      </div>

      ${
        dash.integrations.ai_mode === "demo"
          ? `<div class="alert alert-info text-xs">${icons.sparkle} <strong>Demo Mode Active:</strong> Showing realistic Indian-market sample AI recommendations. Configure Amazon Bedrock credentials (or <code>GEMINI_API_KEY</code>) in <code>.env</code> for live generative AI.</div>`
          : ""
      }

      <div class="card card-cream mb-3">
        <form id="rec-form" class="form-row" style="grid-template-columns:1fr 1fr 1.2fr auto;align-items:end;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="rec-budget">Gift Budget (₹ INR)</label>
            <input class="form-input" id="rec-budget" type="number" min="100" max="100000" required value="${currentBudget}" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="rec-category">Category Filter</label>
            <select class="form-select" id="rec-category">
              <option value="">All Categories</option>
              ${GIFT_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="rec-prefs">Extra Hints (optional)</label>
            <input class="form-input" id="rec-prefs" type="text" placeholder="e.g. coffee, minimalist, travel" />
          </div>
          <div>
            <button class="btn btn-gold" type="submit" id="rec-submit-btn">${icons.sparkle} Generate</button>
          </div>
        </form>
      </div>

      <div class="flex items-center justify-between flex-wrap gap-2 mb-3" id="rec-meta"></div>
      <div id="rec-results">${miniGiftLoader("Searching the Midnight Vault for ideal gifts...")}</div>
      `
    );
    bindNavbar(navigate);

    const fetchRecs = async (isRefresh = false) => {
      const budget = Number(document.getElementById("rec-budget").value) || 500;
      const category = document.getElementById("rec-category").value;
      const preferences = document.getElementById("rec-prefs").value.trim();
      const resultsEl = document.getElementById("rec-results");
      const metaEl = document.getElementById("rec-meta");
      const btn = document.getElementById("rec-submit-btn");
      btn.disabled = true;
      resultsEl.innerHTML = miniGiftLoader(`Tailoring ideas around ${formatINR(budget)}...`);
      try {
        const res = await api.getRecommendations({
          budget,
          category,
          preferences,
          exclude_ids: isRefresh ? shownIds : [],
          save_budget: true,
        });
        shownIds = res.recommendations.map((r) => r.id);
        metaEl.innerHTML = `
          <div class="text-sm" style="color:var(--silver);">
            Showing <strong style="color:var(--champagne);">${res.recommendations.length}</strong> curated gifts for <strong style="color:var(--pearl);">${esc(res.personalized_for)}</strong>
            &middot; Price band: <strong style="color:var(--champagne);">${formatINR(res.price_window.min)} – ${formatINR(res.price_window.max)}</strong>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="rec-refresh-btn">${icons.shuffle} Refresh Ideas</button>
        `;
        resultsEl.innerHTML = renderGiftCardsHtml(res.recommendations);
        document.getElementById("rec-refresh-btn")?.addEventListener("click", () => fetchRecs(true));
      } catch (err) {
        resultsEl.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
      } finally {
        btn.disabled = false;
      }
    };

    document.getElementById("rec-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      fetchRecs(false);
    });
    await fetchRecs(false);
  } catch (err) {
    root.innerHTML = wrapParticipantLayout("recommendations", `<div class="alert alert-error">${esc(err.message)}</div>`);
    bindNavbar(navigate);
  }
}

export async function renderWishPage(root, navigate) {
  root.innerHTML = wrapParticipantLayout("wish", miniGiftLoader("Opening your wish scroll..."));
  bindNavbar(navigate);

  try {
    const data = await api.getWish();
    const { wishes_locked, wish } = data;
    const isSubmitted = Boolean(wish);
    let imageDataUrl = "";
    let removeImage = false;

    root.innerHTML = wrapParticipantLayout(
      "wish",
      `
      <div class="page-head">
        <div>
          <span class="eyebrow">${icons.heart} One-Wish Rule</span>
          <h1 class="mt-2">Submit Your One Gift Wish</h1>
          <p>Every participant submits exactly one wish. Edit freely until your organiser locks submissions.</p>
        </div>
        <div>${statusBadge(isSubmitted ? "Submitted" : "Pending")}</div>
      </div>

      ${
        wishes_locked
          ? `<div class="alert alert-info">${icons.lock} Wish submissions have been locked by your organiser. You can view your wish below, but editing is closed.</div>`
          : ""
      }

      <div class="card" style="max-width:720px;">
        <div id="wish-err"></div>
        <form id="wish-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="wish-desc">Describe Your Desired Gift</label>
            <textarea class="form-textarea" id="wish-desc" required ${wishes_locked ? "disabled" : ""} placeholder="e.g. A personalised journal with cute stationery, or a matte ceramic coffee mug...">${esc(wish?.description || "")}</textarea>
            <span class="form-hint">Your real identity is never shown alongside this wish.</span>
          </div>
          <div class="form-group">
            <label class="form-label" for="wish-cat">Optional Gift Category</label>
            <select class="form-select" id="wish-cat" ${wishes_locked ? "disabled" : ""}>
              <option value="General">General / Any Category</option>
              ${GIFT_CATEGORIES.map((c) => `<option value="${esc(c)}" ${wish?.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Optional Reference Image <span class="text-muted">(PNG, JPG, WEBP, GIF — max 2 MB)</span></label>
            ${
              !wishes_locked
                ? `<label class="upload-zone" for="wish-file" style="display:block;">
                     <div class="text-sm font-semibold" style="color:var(--champagne);">Click to choose a reference photo</div>
                     <div class="text-xs text-muted mt-1">Visible strictly to you, your organiser, and your assigned Secret Santa.</div>
                     <input type="file" id="wish-file" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none;" />
                   </label>`
                : ""
            }
            <div id="wish-img-wrap" class="text-center">
              ${
                wish?.image_url
                  ? `<img src="${esc(wish.image_url)}" alt="Wish reference" class="wish-img-preview" />
                     ${!wishes_locked ? `<button type="button" class="btn btn-danger btn-sm mt-2" id="remove-wish-img">Remove Image</button>` : ""}`
                  : ""
              }
            </div>
          </div>
          ${
            !wishes_locked
              ? `<button class="btn btn-gold" id="wish-save-btn" type="submit">${icons.heart} ${isSubmitted ? "Save Wish Changes" : "Submit My One Wish"}</button>`
              : ""
          }
        </form>
      </div>
      `
    );
    bindNavbar(navigate);

    document.getElementById("wish-file")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        showToast("Image must be 2 MB or smaller.", "error");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        imageDataUrl = String(reader.result || "");
        removeImage = false;
        const wrap = document.getElementById("wish-img-wrap");
        wrap.innerHTML = `<img src="${imageDataUrl}" alt="Preview" class="wish-img-preview" /><button type="button" class="btn btn-danger btn-sm mt-2" id="remove-wish-img">Remove Image</button>`;
        document.getElementById("remove-wish-img")?.addEventListener("click", () => {
          imageDataUrl = "";
          removeImage = true;
          wrap.innerHTML = "";
        });
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("remove-wish-img")?.addEventListener("click", () => {
      imageDataUrl = "";
      removeImage = true;
      document.getElementById("wish-img-wrap").innerHTML = "";
    });

    document.getElementById("wish-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = document.getElementById("wish-err");
      const btn = document.getElementById("wish-save-btn");
      errBox.innerHTML = "";
      const payload = {
        description: document.getElementById("wish-desc").value.trim(),
        category: document.getElementById("wish-cat").value,
        ...(imageDataUrl ? { image_data: imageDataUrl } : {}),
        ...(removeImage ? { remove_image: true } : {}),
      };
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span> Saving...`;
      try {
        if (isSubmitted) {
          await api.updateWish(payload);
          showToast("Your wish has been updated!");
        } else {
          await api.submitWish(payload);
          showToast("Your one Secret Santa wish has been submitted!");
        }
        renderWishPage(root, navigate);
      } catch (err) {
        errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
      } finally {
        btn.disabled = false;
      }
    });
  } catch (err) {
    root.innerHTML = wrapParticipantLayout("wish", `<div class="alert alert-error">${esc(err.message)}</div>`);
    bindNavbar(navigate);
  }
}

export async function renderRevealPage(root, navigate) {
  root.innerHTML = wrapParticipantLayout("reveal", miniGiftLoader("Summoning your secret gift box..."));
  bindNavbar(navigate);

  try {
    const data = await api.getReveal();
    if (!data.matched) {
      root.innerHTML = wrapParticipantLayout(
        "reveal",
        `
        <div class="reveal-stage mt-4">
          <div class="reveal-chamber">
            ${cuteSnowmanSvg(94)}
            <h1 class="mt-2" style="font-size:1.85rem;">Matching Not Ready Yet</h1>
            <p class="mt-2" style="max-width:460px;margin:0.6rem auto 1.6rem;color:var(--silver);">
              ${esc(data.message)} Once your organiser completes matching, your glowing ruby-red gift box will appear right here!
            </p>
            <div class="flex gap-2 flex-wrap" style="justify-content:center;">
              <a class="btn btn-primary" href="#/participant/wish">${icons.heart} Update My Wish</a>
              <a class="btn btn-outline" href="#/participant/recommendations">${icons.sparkle} Preview AI Gift Ideas</a>
            </div>
          </div>
        </div>
        `
      );
      bindNavbar(navigate);
      return;
    }

    // Stage 3 & Stage 4: Recipient Reveal + Celebration
    const renderMissionStage = (withCelebration = false) => {
      const rec = data.recipient;
      root.innerHTML = wrapParticipantLayout(
        "reveal",
        `
        <div class="reveal-stage">
          <div class="mission-card">
            <div class="mission-banner flex items-center justify-between flex-wrap gap-3">
              <div>
                <span class="eyebrow">${icons.sparkle} Your Christmas Surprise Awaits!</span>
                <h1 class="mt-2" style="font-size:1.35rem;color:var(--champagne);">YOUR SECRET SANTA MISSION BEGINS!</h1>
                <div class="flex items-center gap-3 mt-3">
                  <div class="alias-avatar alias-avatar-lg" style="background:${esc(rec.avatar_color)};">${esc(rec.avatar_emoji)}</div>
                  <div>
                    <div class="text-xs" style="color:var(--silver);text-transform:uppercase;letter-spacing:0.08em;">Your Secret Santa recipient is...</div>
                    <div class="mission-alias-spotlight">${esc(rec.anonymous_name.toUpperCase())}</div>
                  </div>
                </div>
              </div>
              <div style="text-align:right;">
                <div class="text-xs" style="color:var(--champagne);">Available Budget</div>
                <div style="font-family:var(--font-display);font-size:1.65rem;font-weight:700;color:var(--pearl);">${formatINR(data.budget)}</div>
                <button type="button" class="btn btn-outline btn-sm mt-2" id="replay-reveal-btn">${icons.gift} Replay Gift Reveal</button>
              </div>
            </div>
            <div class="mission-body">
              <div class="grid-2 mb-3">
                <div class="card card-emerald">
                  <div class="text-xs font-bold" style="color:var(--champagne);text-transform:uppercase;letter-spacing:0.08em;">Recipient's One Wish</div>
                  ${
                    rec.wish
                      ? `<div class="mt-2 font-semibold" style="color:var(--pearl);font-size:1.02rem;">"${esc(rec.wish.description)}"</div>
                         <div class="mt-2"><span class="badge badge-gold">${esc(rec.wish.category)}</span></div>
                         ${rec.wish.image_url ? `<img src="${esc(rec.wish.image_url)}" alt="Recipient wish reference" class="wish-img-preview" style="margin-left:0;" />` : ""}`
                      : `<p class="text-sm mt-2" style="color:var(--silver);">No wish submitted yet—check their interests and AI gift picks below!</p>`
                  }
                </div>
                <div class="card card-burgundy">
                  <div class="text-xs font-bold" style="color:var(--champagne);text-transform:uppercase;letter-spacing:0.08em;">Preferences & Progress</div>
                  <p class="text-sm mt-2" style="color:var(--pearl);">${rec.preferences ? esc(rec.preferences) : "Open to thoughtful festive surprises!"}</p>
                  <div class="form-group mt-3" style="margin-bottom:0;">
                    <label class="form-label text-xs" for="my-gift-status">Your Shopping Progress</label>
                    <select class="form-select" id="my-gift-status">
                      ${["Pending", "Buying", "Wrapped", "Exchanged"]
                        .map((s) => `<option value="${s}" ${data.exchange_status === s ? "selected" : ""}>${s}</option>`)
                        .join("")}
                    </select>
                  </div>
                </div>
              </div>

              <div class="alert alert-info text-xs">
                ${icons.lock} Complete privacy enforced: recipient's real name, phone number, and organisation ID are strictly confidential. Label your gift tag only with <strong style="color:var(--champagne);">${esc(rec.anonymous_name)}</strong>!
              </div>

              <div class="flex items-center justify-between flex-wrap gap-2 mt-3 mb-2">
                <h3 style="font-size:1.22rem;">AI Gift Suggestions for ${esc(rec.anonymous_name)}</h3>
                <a class="btn btn-gold btn-sm" href="#/participant/recommendations">${icons.sparkle} Explore More Gift Suggestions</a>
              </div>
              ${renderGiftCardsHtml(data.recommendations.recommendations)}
            </div>
          </div>
        </div>
        `
      );
      bindNavbar(navigate);

      if (withCelebration) {
        launchGoldenConfetti(54);
      }

      document.getElementById("replay-reveal-btn")?.addEventListener("click", () => {
        renderBoxStage();
      });

      document.getElementById("my-gift-status")?.addEventListener("change", async (e) => {
        try {
          await api.updateExchangeStatus(e.target.value);
          data.exchange_status = e.target.value;
          showToast(`Gift progress updated to ${e.target.value}!`);
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    };

    // Stage 1 & Stage 2: Mysterious 3D Gift Box -> Shake -> Ribbon Loosen -> Lid Open -> Golden Light Burst
    const renderBoxStage = () => {
      root.innerHTML = wrapParticipantLayout(
        "reveal",
        `
        <div class="reveal-stage mt-2">
          <div class="reveal-chamber">
            <span class="eyebrow">${icons.sparkle} Midnight Secret Dispatch</span>
            <h1 class="mt-2" style="font-size:clamp(1.6rem,3vw,2.2rem);">Someone Special Is Waiting<br/>For Your Surprise...</h1>
            <p class="mt-2 text-sm" style="color:var(--silver);max-width:460px;margin:0.5rem auto 0;">
              Click below to shake the ruby-red box, loosen the golden ribbon, and reveal your confidential Secret Santa mission.
            </p>
            ${giftBox3DMarkup()}
            <button class="btn btn-gold btn-lg mt-2" id="unwrap-btn">${icons.gift} UNWRAP YOUR SECRET GIFT</button>
          </div>
        </div>
        `
      );
      bindNavbar(navigate);

      const startOpening = async () => {
        const box = document.getElementById("luxury-gift-box");
        const btn = document.getElementById("unwrap-btn");
        if (!box || box.dataset.opening === "1") return;
        box.dataset.opening = "1";
        if (btn) {
          btn.disabled = true;
          btn.innerHTML = `<span class="spinner"></span> Unwrapping magic...`;
        }

        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const markOpenedPromise = api.markRevealOpened().catch(() => {});

        if (reduced) {
          await markOpenedPromise;
          data.reveal_opened = true;
          return renderMissionStage(false);
        }

        // Phase 1: Gentle shake
        box.classList.add("is-shaking");
        setTimeout(() => {
          // Phase 2: Ribbon loosens, lid opens, radiant golden light erupts
          box.classList.remove("is-shaking");
          box.classList.add("is-opening");
          launchGoldenConfetti(32);
        }, 680);

        setTimeout(async () => {
          await markOpenedPromise;
          data.reveal_opened = true;
          // Phase 3 & 4: Recipient reveal card + golden celebration
          renderMissionStage(true);
        }, 1680);
      };

      document.getElementById("unwrap-btn")?.addEventListener("click", startOpening);
      document.getElementById("luxury-gift-box")?.addEventListener("click", startOpening);
    };

    if (data.reveal_opened) {
      renderMissionStage(false);
    } else {
      renderBoxStage();
    }
  } catch (err) {
    root.innerHTML = wrapParticipantLayout("reveal", `<div class="alert alert-error">${esc(err.message)}</div>`);
    bindNavbar(navigate);
  }
}
