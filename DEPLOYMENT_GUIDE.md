# Production Deployment Guide

**Target Stack:** Next.js 14 on Vercel + MongoDB Atlas (`Cluster0`, database `portfolio`) + Firebase Authentication (`portfolio-ms-2026`)  
**Canonical Domain:** `https://mohanasundaram.site`

---

## 1. MongoDB Atlas Setup (`Cluster0`)

1. Open MongoDB Atlas -> **Database Access**:
   - Confirm user `portfolio_backend` exists with `readWrite` role scoped to database `portfolio` (avoid broad admin/atlasAdmin roles for the runtime app user).
2. Open **Network Access**:
   - Ensure Vercel serverless outbound traffic is permitted (standard Atlas setup for serverless deployments without static egress IP: `0.0.0.0/0` combined with strong DB user password + TLS, unless using Vercel Private/Static IP integration).
3. Copy the SRV connection string and URL-encode any special characters in the password (`@`, `:`, `/`, `#`, `%`).

---

## 2. Firebase Console Setup (`portfolio-ms-2026`)

1. **Authentication -> Sign-in method**:
   - Enable **Email/Password** provider.
   - Do **not** enable open public user registration or unverified anonymous auth.
2. **Authentication -> Users**:
   - Add or verify the owner administrator account (`mohanasundaram25355@gmail.com`) and copy its **User UID**.
3. **Authentication -> Settings -> Authorized domains**:
   - Add `mohanasundaram.site`, `www.mohanasundaram.site`, and `mohanasundaram-portfolio-2026-v3.vercel.app` (plus `localhost` for local dev).
4. **Project Settings -> Service Accounts**:
   - Generate a Firebase Admin SDK JSON key and extract `project_id`, `client_email`, and `private_key` for server-side environment variables only.
5. **Project Settings -> General -> Web App (`Portfolio`)**:
   - Confirm client config matches `NEXT_PUBLIC_FIREBASE_*` values.

---

## 3. Vercel Environment Variables (Production & Preview)

Generate a cryptographically random 64-hex-character session secret locally:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Configure the following variables in **Vercel -> Project -> Settings -> Environment Variables**:

### Server-Only Private Secrets (NEVER prefix with `NEXT_PUBLIC_`)
| Variable | Required | Value Guidance |
|---|---|---|
| `MONGODB_URI` | Yes | `mongodb+srv://portfolio_backend:<url_encoded_password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority` |
| `MONGODB_DB` | Yes | `portfolio` |
| `FIREBASE_ADMIN_PROJECT_ID` | Yes | `portfolio-ms-2026` |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Yes | Service account `client_email` |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Yes | Full PEM key (`-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----`) |
| `FIREBASE_ADMIN_UID` | Recommended | Exact Firebase Auth User UID of `mohanasundaram25355@gmail.com` |
| `ADMIN_EMAIL` | Yes | `mohanasundaram25355@gmail.com` |
| `ADMIN_SESSION_SECRET` | Yes | Output of 32-byte random generator above (minimum 32 chars) |
| `FIREBASE_DATABASE_URL` | Optional | Set ONLY if running a one-time RTDB data import via Admin System seeding |

### Public Configuration
| Variable | Required | Value Guidance |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes | `https://mohanasundaram.site` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Yes | Firebase Web App API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Yes | `portfolio-ms-2026.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Yes | `portfolio-ms-2026` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Optional | `portfolio-ms-2026.firebasestorage.app` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Optional | Project sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Yes | Firebase Web App ID |
| `NEXT_PUBLIC_EMAILJS_*` | Optional | EmailJS public client config for `/contact` |

---

## 4. Custom Domain & Post-Deploy Checklist

1. In **Vercel -> Project -> Settings -> Domains**, bind `mohanasundaram.site` (primary) and redirect `www.mohanasundaram.site` -> `mohanasundaram.site` over HTTPS.
2. Trigger a production deployment after saving all environment variables.
3. Verify public endpoints:
   - `https://mohanasundaram.site/`
   - `https://mohanasundaram.site/robots.txt`
   - `https://mohanasundaram.site/sitemap.xml`
   - `https://mohanasundaram.site/llms.txt`
   - `https://mohanasundaram.site/api/public/profile`
4. Sign in at `https://mohanasundaram.site/admin/login` using the Firebase Email/Password account (`mohanasundaram25355@gmail.com`).
5. Visit `https://mohanasundaram.site/admin/system`:
   - Confirm Firebase Auth + Session, Rate Limiting, Firebase Admin SDK, MongoDB Atlas (`portfolio` collections), and GridFS (`portfolioMedia`) all show **CONNECTED / ACTIVE**.
   - Click **Initialize Database (Safe Seed)** if `portfolio` collections are empty (non-destructive).
6. Submit a test inquiry at `https://mohanasundaram.site/contact` and verify it appears under the **Messages** tab in `/admin`.
7. Test unauthorized rejection by logging in with a non-owner test account or incognito invalid request and confirm `403` / `401` denial.
