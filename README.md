# GiftGuard AI — AI-Powered Secret Santa Platform

**Secret Gifts. Smart Matches. Complete Privacy.**

GiftGuard AI is a full-stack, privacy-focused Secret Santa event management platform featuring completely separate Organiser and Participant portals, unique AI-generated festive identities, a one-wish workflow with optional reference images, cryptographically shuffled 1-to-1 Secret Santa matching, and budget-smart Indian-market gift recommendations in INR (₹).

---

## Quick Start (Zero External Dependencies)

The default stack runs out-of-the-box with Python 3.10+ standard library and SQLite persistence—no `pip install` or `npm install` needed to run locally:

```bash
cd giftguard-ai
python3 run.py
```

Open **http://127.0.0.1:8000** in your browser.

---

## Demo Accounts (Seeded Automatically)

These accounts and records are for local testing only. The server seeds them automatically; do not expose a deployment using these fixed demo credentials to the public internet.

| Portal | Login Details | Event | Notes |
| --- | --- | --- | --- |
| **Organiser** | Email: `organiser@giftguard.ai` / Password: `Organiser@2026` | Owns both sample events | Full dashboard, match generator, participant tracking |
| **Participant (Pre-Match)** | Event Code: `GIFT-XMAS-4829` / Phone: `9876543211` / Password: `Santa@2026` | Winter Spark Tech Fest 2026 | Ready for wish editing, AI ideas, and testing matching |
| **Participant (Matched)** | Event Code: `STAR-NOEL-7314` / Phone: `9820111221` / Password: `Santa@2026` | Design Studio Holiday Exchange | Ready to unwrap the Secret Santa Mission card |

---

## Pages Implemented (14 Total)

1. Landing Page (`#/`)
2. Organiser Registration (`#/organiser/register`)
3. Organiser Login (`#/organiser/login`)
4. Organiser Dashboard (`#/organiser/dashboard`)
5. Create Event Page (`#/organiser/events/new`)
6. Participant Management Page (`#/organiser/events/:id/participants`)
7. Matching Results Page (`#/organiser/events/:id/matches`)
8. Participant Registration (`#/participant/register`)
9. Participant Login (`#/participant/login`)
10. Participant Dashboard (`#/participant/dashboard`)
11. Budget & AI Gift Recommendations (`#/participant/recommendations`)
12. Submit One Wish Page (`#/participant/wish`)
13. Secret Santa Reveal Page (`#/participant/reveal`)
14. Profile & Settings Page (`#/profile`)

---

## Privacy & Security Architecture

- **Strict Portal & Role Separation**: Organiser endpoints reject participant tokens (`403 Forbidden`), and participant endpoints reject organiser tokens (`403 Forbidden`).
- **Database-Layer Privacy Isolation**: Participant queries (`/api/participant/dashboard`, `/api/participant/reveal`) never select or return other participants' real names, phone numbers, org IDs, or the full matching list.
- **Event Ownership Isolation**: Only the organiser who created an event can view, update, lock wishes, export CSV, or run matches for that event.
- **Authentication**: Salted PBKDF2-HMAC-SHA256 password hashing (260,000 iterations) with constant-time comparison and server-side SHA-256-hashed session tokens stored in `HttpOnly`, `SameSite=Lax` cookies.
- **Safe Reference Image Uploads**: Base64 images are validated by size (max 2 MB), extension, and binary magic bytes, stored with random filenames, and served through an authorized route (`/api/uploads/:filename`) that allows access only to the wish owner, the event organiser, or the assigned Secret Santa.
- **Security Headers**: Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`.
- **CSV Injection Protection**: Neutralizes formula prefixes on organiser CSV exports.

---

## Project Structure

```text
giftguard-ai/
├── run.py                          # Launches server + initializes & seeds SQLite DB
├── .env.example                    # Environment variables template (never expose in frontend)
├── backend/
│   ├── config.py                   # Pure-stdlib .env loader & integration status
│   ├── db.py                       # SQLite schema & WAL connection helper
│   ├── auth.py                     # PBKDF2 hashing, sessions, cookies, validators
│   ├── matching.py                 # Cryptographic Hamiltonian-cycle Secret Santa matcher
│   ├── ai_service.py               # Bedrock / Gemini adapter + Indian-market Demo AI engine
│   ├── aws_lambda_handler.py       # AWS Lambda + API Gateway v2 deployment adapter
│   ├── mysql_schema.sql            # Production MySQL 8.0+ schema mirroring SQLite
│   ├── dynamodb_schema.json        # Amazon DynamoDB table & GSI definitions
│   ├── seed.py                     # Idempotent demo data seeder
│   ├── server.py                   # Full-stack REST API + static SPA server
│   └── requirements.txt            # Optional deps for AWS / MySQL / Flask deployment
└── frontend/
    ├── index.html
    ├── css/styles.css              # Dark green, cream, white & gold luxury festive theme
    └── js/
        ├── app.js                  # Hash router & auth guards
        ├── api.js                  # Same-origin cookie-auth REST client
        ├── state.js                # In-memory state (no sensitive data in localStorage)
        ├── layout.js               # Navbar, footer & role sidebars
        ├── ui.js                   # Escaping, toasts, modals, formatters, icons, snowfall
        └── pages/
            ├── public.js           # Landing + Organiser/Participant Auth pages
            ├── organiser.js        # Dashboard, Create Event, Participants, Matches
            ├── participant.js      # Dashboard, AI Recommendations, One Wish, Reveal
            └── profile.js          # Role-aware Profile & Settings page
```

---

## Optional AWS / Production Integration

1. Copy `.env.example` to `.env` and set your credentials.
2. **Amazon Bedrock**: Configure `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `BEDROCK_MODEL_ID` (and install `boto3`). When unset, GiftGuard AI clearly runs in **Demo Mode** with realistic Indian-market gift recommendations and festive aliases.
3. **MySQL**: Apply `backend/mysql_schema.sql` and configure `MYSQL_*` variables.
4. **Amazon DynamoDB / Lambda / API Gateway / Cognito**: Use `backend/dynamodb_schema.json` and `backend/aws_lambda_handler.py`.
5. **Frontend Note**: Because Node.js/npm was not available in the local build environment, the frontend uses a zero-build modular ES6 SPA and custom CSS mirroring Tailwind-style responsive utility design so it runs immediately without compilation. It can be hosted on AWS Amplify or CloudFront/S3 or migrated into a React + Vite project using the exact same REST API contract in `frontend/js/api.js`.

---

## Upload to GitHub

1. Create an empty repository on GitHub. Do not initialize it with a README or other files.
2. From this project directory, connect the repository and push the source:

```bash
git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPOSITORY>.git
git add .
git commit -m "Prepare GiftGuard AI for GitHub"
git branch -M main
git push -u origin main
```

The `.gitignore` excludes `.env` files, the local SQLite database, uploaded files, and machine-specific files. Keep real credentials in GitHub Actions secrets or your hosting provider's environment settings, never in the repository. Choose a license before publishing if you want to grant others permission to reuse the code.
