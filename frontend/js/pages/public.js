import { api } from "../api.js";
import {
  cuteElfSvg,
  cuteGingerbreadSvg,
  cutePenguinSvg,
  cuteReindeerSvg,
  cuteSnowmanSvg,
  goldenBellsSvg,
  grandChristmasTreeSvg,
  luxuryWreathSvg,
  palaceSkylineSvg,
  santaSleighSvg,
} from "../art.js";
import { bindNavbar, renderFooter, renderNavbar } from "../layout.js";
import { setAuthState, state } from "../state.js";
import { esc, icons, showToast } from "../ui.js";

export function renderLandingPage(root, navigate) {
  root.innerHTML = `
    ${renderNavbar()}
    <section class="hero">
      <div class="moon-orb" aria-hidden="true"></div>
      ${santaSleighSvg()}
      <div class="container hero-grid">
        <div>
          <span class="eyebrow">${icons.sparkle} Secret Gifts. Smart Matches. Complete Privacy.</span>
          <h1>Welcome to Your <span class="gold-text">Midnight Christmas</span> Wonderland</h1>
          <p class="hero-tagline">"Where every identity hides a mystery and every gift creates a memory."</p>
          <p class="hero-desc">
            Step inside an enchanting Secret Santa experience built with complete privacy.
            Receive a unique AI festive nickname, submit one confidential wish, unwrap your
            mission through a cinematic 3D gift reveal, and discover curated ₹-budget Indian-market gifts.
          </p>
          <div class="hero-actions">
            <a class="btn btn-gold btn-lg" href="#/participant/register">${icons.gift} Join as Participant</a>
            <a class="btn btn-primary btn-lg" href="#/organiser/login">${icons.shield} Login as Organiser</a>
          </div>
          <div class="hero-trust">
            <span class="hero-trust-item">${icons.lock} Separate Role Portals</span>
            <span class="hero-trust-item">${icons.shuffle} Zero Self-Matches</span>
            <span class="hero-trust-item">${icons.sparkle} AI ₹ Gift Concierge</span>
          </div>
        </div>
        <div class="hero-visual">
          ${grandChristmasTreeSvg()}
          <div class="floating-mini-card left">
            <div class="flex items-center gap-2">
              <span style="font-size:1.3rem;">❄️</span>
              <div>
                <div class="font-bold" style="color:var(--champagne);">Snowflake Nova</div>
                <div class="text-xs text-muted">Identity Confidential</div>
              </div>
            </div>
          </div>
          <div class="floating-mini-card right">
            <div class="flex items-center gap-2">
              <span class="pulse-dot"></span>
              <div>
                <div class="font-bold" style="color:var(--pearl);">GIFT-XMAS-4829</div>
                <div class="text-xs" style="color:var(--champagne);">AI Budget ₹350–₹550</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      ${palaceSkylineSvg()}
    </section>

    <section class="section">
      <div class="container">
        <div class="text-center mb-3" style="max-width:680px;margin:0 auto 2.6rem;">
          <span class="eyebrow">How The Magic Works</span>
          <h2 style="font-size:clamp(1.7rem,3vw,2.35rem);margin-top:0.8rem;">Four Steps Under the Midnight Sky</h2>
          <p class="text-muted mt-2">From generating your gilded event code to unwrapping the ruby-red surprise box, every moment stays private and effortless.</p>
        </div>
        <div class="grid-4">
          <div class="card feature-card card-emerald">
            <div class="step-badge">1</div>
            <h3 style="font-size:1.12rem;">Create Event</h3>
            <p class="text-sm mt-1" style="color:var(--silver);">Host configures dates, ₹ budget limits, and shares an auto-generated unique code.</p>
          </div>
          <div class="card feature-card card-burgundy">
            <div class="step-badge">2</div>
            <h3 style="font-size:1.12rem;">Join Anonymously</h3>
            <p class="text-sm mt-1" style="color:var(--silver);">Guests validate the code and receive a unique festive AI nickname inside the event.</p>
          </div>
          <div class="card feature-card card-emerald">
            <div class="step-badge">3</div>
            <h3 style="font-size:1.12rem;">Make One Wish</h3>
            <p class="text-sm mt-1" style="color:var(--silver);">Submit one secret gift wish with category and optional reference photo before wish lock.</p>
          </div>
          <div class="card feature-card card-burgundy">
            <div class="step-badge">4</div>
            <h3 style="font-size:1.12rem;">Unwrap & Surprise</h3>
            <p class="text-sm mt-1" style="color:var(--silver);">Open your animated 3D ruby gift box to discover your recipient and AI gift picks.</p>
          </div>
        </div>

        <div class="character-strip">
          ${cuteSnowmanSvg(76)}
          ${cuteReindeerSvg(78)}
          <div style="text-align:center;max-width:340px;">
            <div style="display:flex;justify-content:center;gap:0.5rem;align-items:center;margin-bottom:0.35rem;">
              ${goldenBellsSvg(36)}
              ${luxuryWreathSvg(42)}
            </div>
            <div class="gold-text font-bold" style="font-family:var(--font-display);font-size:1.05rem;">A Midnight Celebration Cast</div>
            <p class="text-xs text-muted mt-1">Reindeer, snowmen, elves, penguins & gingerbread bring warmth to every anonymous identity.</p>
          </div>
          ${cuteElfSvg(74)}
          ${cutePenguinSvg(74)}
          ${cuteGingerbreadSvg(70)}
        </div>
      </div>
    </section>

    <section class="section" style="border-top:1px solid rgba(212,175,55,0.2);border-bottom:1px solid rgba(212,175,55,0.2);background:rgba(10,20,26,0.45);">
      <div class="container">
        <div class="text-center" style="max-width:650px;margin:0 auto 2.5rem;">
          <span class="eyebrow">Signature Capabilities</span>
          <h2 style="font-size:clamp(1.7rem,3vw,2.35rem);margin-top:0.8rem;">Crafted for Elegance & Ironclad Privacy</h2>
        </div>
        <div class="grid-2">
          <div class="card feature-card">
            <div class="icon-box">${icons.sparkle}</div>
            <h3 style="font-size:1.22rem;">AI Gift Recommendations</h3>
            <p class="text-sm text-muted mt-1">Enter your budget in Indian Rupees (₹) to unlock 5+ thoughtfully matched ideas priced right around your target across Technology, Books, Fashion, Stationery, Lifestyle, and Personalised Gifts.</p>
          </div>
          <div class="card feature-card">
            <div class="icon-box">${icons.mask}</div>
            <h3 style="font-size:1.22rem;">Anonymous Identity Shield</h3>
            <p class="text-sm text-muted mt-1">Every participant receives a unique alias like Snowflake Nova or Golden Reindeer. Real names, phone numbers, and IDs remain hidden on the server from fellow participants.</p>
          </div>
          <div class="card feature-card">
            <div class="icon-box">${icons.shuffle}</div>
            <h3 style="font-size:1.22rem;">Secure Secret Matching</h3>
            <p class="text-sm text-muted mt-1">Cryptographically shuffled derangement logic guarantees zero self-matches, zero duplicates, and strict 1-to-1 giving and receiving visible solely to the event organiser.</p>
          </div>
          <div class="card feature-card">
            <div class="icon-box">${icons.chart}</div>
            <h3 style="font-size:1.22rem;">Luxury Control Centre</h3>
            <p class="text-sm text-muted mt-1">Live dashboard rings, metallic KPI cards, wish lock toggles, gift exchange status tracking, search/filter controls, and formula-safe CSV exports.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="card card-burgundy" style="padding:2.6rem;display:flex;align-items:center;justify-content:space-between;gap:1.5rem;flex-wrap:wrap;box-shadow:var(--shadow-lg),var(--glow-gold);">
          <div style="max-width:580px;">
            <span class="eyebrow">Where Every Gift Holds a Secret</span>
            <h2 style="font-size:clamp(1.6rem,2.6vw,2.15rem);margin-top:0.75rem;">Ready to Open Your Midnight Palace?</h2>
            <p class="text-sm mt-2" style="color:var(--silver);">Choose your dedicated portal below. Organisers and participants sign in separately to safeguard every mystery.</p>
          </div>
          <div class="flex gap-2 flex-wrap">
            <a class="btn btn-gold btn-lg" href="#/organiser/register">Create Organiser Account</a>
            <a class="btn btn-outline btn-lg" href="#/participant/login">Participant Sign In</a>
          </div>
        </div>
      </div>
    </section>
    ${renderFooter()}
  `;
  bindNavbar(navigate);
}

export function renderOrganiserLogin(root, navigate) {
  root.innerHTML = `
    ${renderNavbar()}
    <div class="auth-shell">
      <div class="auth-card">
        <div class="auth-header">
          <span class="eyebrow">${icons.shield} Organiser Portal</span>
          <h1>Enter as Organiser</h1>
          <p>Direct your Secret Santa events, wish locks, and confidential matches.</p>
        </div>
        <div class="demo-hint">
          <strong>Demo Organiser Account:</strong><br/>
          Email: <code>organiser@giftguard.ai</code> &nbsp;|&nbsp; Password: <code>Organiser@2026</code>
          <div><button type="button" class="btn btn-outline btn-sm mt-2" id="fill-org-demo">Auto-fill Demo Credentials</button></div>
        </div>
        <div id="org-login-err"></div>
        <form id="org-login-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="org-email">Email Address</label>
            <input class="form-input" id="org-email" type="email" required placeholder="you@organisation.com" autocomplete="email" />
          </div>
          <div class="form-group">
            <label class="form-label" for="org-password">Password</label>
            <input class="form-input" id="org-password" type="password" required placeholder="Enter your password" autocomplete="current-password" />
          </div>
          <button class="btn btn-primary btn-block" id="org-login-btn" type="submit">Open Control Centre</button>
        </form>
        <p class="text-center text-sm text-muted mt-3">
          New organiser? <a href="#/organiser/register" style="color:var(--champagne);font-weight:700;">Register here</a><br/>
          Joining an event? <a href="#/participant/login" style="color:#6CE6B7;font-weight:600;">Go to Participant Login</a>
        </p>
      </div>
    </div>
  `;
  bindNavbar(navigate);

  document.getElementById("fill-org-demo")?.addEventListener("click", () => {
    document.getElementById("org-email").value = "organiser@giftguard.ai";
    document.getElementById("org-password").value = "Organiser@2026";
  });

  document.getElementById("org-login-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errBox = document.getElementById("org-login-err");
    const btn = document.getElementById("org-login-btn");
    errBox.innerHTML = "";
    const email = document.getElementById("org-email").value.trim();
    const password = document.getElementById("org-password").value;
    if (!email || !password) {
      errBox.innerHTML = `<div class="alert alert-error">Please enter both email and password.</div>`;
      return;
    }
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Entering palace...`;
    try {
      const res = await api.organiserLogin({ email, password });
      setAuthState({ authenticated: true, role: res.role, user: res.user, integrations: state.integrations });
      showToast(`Welcome back, ${res.user.full_name}!`);
      navigate("#/organiser/dashboard");
    } catch (err) {
      errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Open Control Centre";
    }
  });
}

export function renderOrganiserRegister(root, navigate) {
  root.innerHTML = `
    ${renderNavbar()}
    <div class="auth-shell">
      <div class="auth-card">
        <div class="auth-header">
          <span class="eyebrow">${icons.shield} Host Registration</span>
          <h1>Create Organiser Account</h1>
          <p>Launch and privately manage Midnight Christmas exchanges for your campus or team.</p>
        </div>
        <div id="org-reg-err"></div>
        <form id="org-reg-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="reg-name">Full Name</label>
            <input class="form-input" id="reg-name" type="text" required placeholder="e.g. Ananya Sharma" />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-email">Email Address</label>
            <input class="form-input" id="reg-email" type="email" required placeholder="ananya@college.edu" />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-phone">Phone Number</label>
            <input class="form-input" id="reg-phone" type="tel" required placeholder="+91 98200 12345" />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-pass">Password</label>
            <input class="form-input" id="reg-pass" type="password" required placeholder="Min. 8 chars with letter & number" />
            <span class="form-hint">Protected with salted PBKDF2-SHA256 hashing.</span>
          </div>
          <button class="btn btn-primary btn-block" id="org-reg-btn" type="submit">Create Organiser Account</button>
        </form>
        <p class="text-center text-sm text-muted mt-3">
          Already registered? <a href="#/organiser/login" style="color:var(--champagne);font-weight:700;">Organiser Sign In</a>
        </p>
      </div>
    </div>
  `;
  bindNavbar(navigate);

  document.getElementById("org-reg-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errBox = document.getElementById("org-reg-err");
    const btn = document.getElementById("org-reg-btn");
    errBox.innerHTML = "";
    const payload = {
      full_name: document.getElementById("reg-name").value.trim(),
      email: document.getElementById("reg-email").value.trim(),
      phone: document.getElementById("reg-phone").value.trim(),
      password: document.getElementById("reg-pass").value,
    };
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Creating account...`;
    try {
      const res = await api.organiserRegister(payload);
      setAuthState({ authenticated: true, role: res.role, user: res.user, integrations: state.integrations });
      showToast("Organiser account created!");
      navigate("#/organiser/dashboard");
    } catch (err) {
      errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Create Organiser Account";
    }
  });
}

export function renderParticipantLogin(root, navigate) {
  root.innerHTML = `
    ${renderNavbar()}
    <div class="auth-shell">
      <div class="auth-card">
        <div class="auth-header">
          <span class="eyebrow">${icons.gift} Participant Portal</span>
          <h1>Participant Sign In</h1>
          <p>Access your secret identity, wish card, and glowing gift mission.</p>
        </div>
        <div class="demo-hint">
          <strong>Try Demo Participant Accounts:</strong>
          <div class="flex gap-2 flex-wrap mt-2">
            <button type="button" class="btn btn-outline btn-sm" id="fill-p-unmatched">Pre-Match Event</button>
            <button type="button" class="btn btn-gold btn-sm" id="fill-p-matched">Matched 3D Reveal</button>
          </div>
        </div>
        <div id="p-login-err"></div>
        <form id="p-login-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="pl-code">Event Code</label>
            <input class="form-input" id="pl-code" type="text" required placeholder="e.g. GIFT-XMAS-4829" style="text-transform:uppercase;" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pl-id">Phone Number or College/Org ID</label>
            <input class="form-input" id="pl-id" type="text" required placeholder="e.g. 9876543211 or CS2026-101" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pl-pass">Password</label>
            <input class="form-input" id="pl-pass" type="password" required placeholder="Enter your password" />
          </div>
          <button class="btn btn-gold btn-block" id="p-login-btn" type="submit">Enter Secret Santa Portal</button>
        </form>
        <p class="text-center text-sm text-muted mt-3">
          New to this event? <a href="#/participant/register" style="color:var(--champagne);font-weight:700;">Register as Participant</a><br/>
          Event host? <a href="#/organiser/login" style="color:#FFC1CA;font-weight:600;">Go to Organiser Login</a>
        </p>
      </div>
    </div>
  `;
  bindNavbar(navigate);

  document.getElementById("fill-p-unmatched")?.addEventListener("click", () => {
    document.getElementById("pl-code").value = "GIFT-XMAS-4829";
    document.getElementById("pl-id").value = "9876543211";
    document.getElementById("pl-pass").value = "Santa@2026";
  });
  document.getElementById("fill-p-matched")?.addEventListener("click", () => {
    document.getElementById("pl-code").value = "STAR-NOEL-7314";
    document.getElementById("pl-id").value = "9820111221";
    document.getElementById("pl-pass").value = "Santa@2026";
  });

  document.getElementById("p-login-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errBox = document.getElementById("p-login-err");
    const btn = document.getElementById("p-login-btn");
    errBox.innerHTML = "";
    const payload = {
      event_code: document.getElementById("pl-code").value.trim().toUpperCase(),
      identifier: document.getElementById("pl-id").value.trim(),
      password: document.getElementById("pl-pass").value,
    };
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Entering portal...`;
    try {
      const res = await api.participantLogin(payload);
      setAuthState({ authenticated: true, role: res.role, user: res.user, integrations: state.integrations });
      showToast(`Welcome, ${res.user.anonymous_name}!`);
      navigate("#/participant/dashboard");
    } catch (err) {
      errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Enter Secret Santa Portal";
    }
  });
}

export function renderParticipantRegister(root, navigate) {
  root.innerHTML = `
    ${renderNavbar()}
    <div class="auth-shell">
      <div class="auth-card" style="max-width:550px;">
        <div class="auth-header">
          <span class="eyebrow">${icons.gift} Join Secret Santa</span>
          <h1>Participant Registration</h1>
          <p>Verify your event code to unlock a unique AI-created festive identity.</p>
        </div>
        <div id="pr-err"></div>
        <form id="p-reg-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="pr-code">Unique Event Code</label>
            <div class="input-inline">
              <input class="form-input" id="pr-code" type="text" required placeholder="e.g. GIFT-XMAS-4829" style="text-transform:uppercase;" value="GIFT-XMAS-4829" />
              <button class="btn btn-outline" type="button" id="verify-code-btn">Verify</button>
            </div>
            <div id="code-status" class="mt-1"></div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pr-name">Full Name</label>
              <input class="form-input" id="pr-name" type="text" required placeholder="Your real full name" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pr-orgid">College / Org ID</label>
              <input class="form-input" id="pr-orgid" type="text" required placeholder="e.g. CS2026-209" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pr-phone">Phone Number</label>
              <input class="form-input" id="pr-phone" type="tel" required placeholder="10-digit mobile number" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pr-pass">Password</label>
              <input class="form-input" id="pr-pass" type="password" required placeholder="Min. 8 chars & 1 number" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pr-prefs">Interests / Preferences <span class="text-muted">(optional)</span></label>
            <input class="form-input" id="pr-prefs" type="text" placeholder="e.g. coffee, books, minimalist desk gadgets" />
            <span class="form-hint">Helps your Secret Santa's AI pick thoughtful gifts without revealing who you are.</span>
          </div>
          <div class="alert alert-info text-xs">
            ${icons.lock} Your real name, ID, and phone remain confidential and visible solely to your event organiser.
          </div>
          <button class="btn btn-gold btn-block" id="p-reg-btn" type="submit">Register & Generate My Secret Alias</button>
        </form>
        <p class="text-center text-sm text-muted mt-3">
          Already registered? <a href="#/participant/login" style="color:var(--champagne);font-weight:700;">Participant Sign In</a>
        </p>
      </div>
    </div>
  `;
  bindNavbar(navigate);

  const codeStatus = document.getElementById("code-status");
  const verifyCode = async () => {
    const code = document.getElementById("pr-code").value.trim().toUpperCase();
    if (!code) return false;
    codeStatus.innerHTML = `<span class="text-xs text-muted">Validating event code...</span>`;
    try {
      const res = await api.validateEventCode(code);
      const ev = res.event;
      codeStatus.innerHTML = `
        <div class="alert alert-success text-xs" style="margin-bottom:0;margin-top:0.35rem;">
          Verified: <strong>${esc(ev.name)}</strong> (${esc(ev.organisation)}) — Budget ₹${ev.min_budget}–₹${ev.max_budget}
          ${ev.matching_completed ? `<br/><span style="color:var(--danger-fg);">Note: Matching is already completed for this event.</span>` : ""}
        </div>
      `;
      return !ev.matching_completed;
    } catch (err) {
      codeStatus.innerHTML = `<div class="alert alert-error text-xs" style="margin-bottom:0;margin-top:0.35rem;">${esc(err.message)}</div>`;
      return false;
    }
  };

  document.getElementById("verify-code-btn")?.addEventListener("click", verifyCode);

  document.getElementById("p-reg-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errBox = document.getElementById("pr-err");
    const btn = document.getElementById("p-reg-btn");
    errBox.innerHTML = "";
    const payload = {
      event_code: document.getElementById("pr-code").value.trim().toUpperCase(),
      full_name: document.getElementById("pr-name").value.trim(),
      org_id: document.getElementById("pr-orgid").value.trim().toUpperCase(),
      phone: document.getElementById("pr-phone").value.trim(),
      password: document.getElementById("pr-pass").value,
      preferences: document.getElementById("pr-prefs").value.trim(),
    };
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Creating your secret identity...`;
    try {
      const res = await api.participantRegister(payload);
      setAuthState({ authenticated: true, role: res.role, user: res.user, integrations: state.integrations });
      showToast(`Welcome, ${res.user.anonymous_name}! Your secret identity is ready.`);
      navigate("#/participant/dashboard");
    } catch (err) {
      errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Register & Generate My Secret Alias";
    }
  });
}
