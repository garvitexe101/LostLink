# LostLink — Chitkara University Lost & Found

> **Lost, found, back to you.**  
> A full-stack campus lost-and-found platform built for **Chitkara University, Rajpura Campus**, combining a **Node.js + Express MVC** backend, **MongoDB Atlas** persistence, a **100-point rule-based matching engine**, **React 18** interactive UI modules, and an interactive **13-zone Leaflet satellite campus map**.

- **Live Production App (Final Evaluation `FE/`):** https://lostlink-chitkara-university.vercel.app
- **GitHub Repository:** https://github.com/garvitexe101/LostLink

---

## Repository Structure

This repository is organized by continuous evaluation milestones:

| Folder | Evaluation Stage | Contents & Architecture |
| :--- | :--- | :--- |
| **[`CE1/`](./CE1)** | **Continuous Evaluation 1** | Initial Phase 1 static prototype using semantic HTML, CSS stylesheets, and vanilla JavaScript (`index.html`, `browse.html`, `lost.html`, `found.html`, `map.html`, `item.html`, `profile.html`, `admin.html`, `how-it-works.html`). |
| **[`CE2/`](./CE2)** | **Continuous Evaluation 2** | Complete pre-React MVC backend (`Express`, `Mongoose`, REST API routes, JWT + Firebase auth, rule-based matching, email & in-app notifications, Postman API collection) paired with the multi-page frontend. |
| **[`FE/`](./FE)** | **Final Evaluation (Deployed)** | Full-stack production build deployed on Vercel (`rootDirectory: FE`). Adds **8 React 18 components** bundled via `esbuild-wasm`, the **Found Response workflow** on lost-item pages (`POST /api/items/:id/found`), **13 updated campus map zones** with custom pin icons, and serverless MongoDB resilience (`api/index.js`, `vercel.json`). |

> **Deployment Note:** Vercel is configured with `rootDirectory: "FE"`, so `https://lostlink-chitkara-university.vercel.app` builds and serves strictly the Final Evaluation (`FE/`) application.

---

## Key Features (Final Evaluation — `FE/`)

### 1. React 18 Interactive UI Components (`FE/client/src/components/`)
All React components are bundled into `FE/frontend/react/lostlink-react.js` and `lostlink-react.css` via `esbuild-wasm` (`FE/client/build.js`):
- **`LiveTrustStrip`** — Live campus metrics bar (`activeReports`, `returnedItems`, `possibleMatches`, `zonesCount`) on the homepage.
- **`NotificationBell`** — Authenticated top-bar notification dropdown with unread badge polling and mark-as-read actions.
- **`BrowseDirectory`** — Interactive search, category/zone/status filter chips, and live report cards on `browse.html`.
- **`LiveMatchHint`** — Real-time debounced opposite-type match suggestions while typing a new report on `lost.html` / `found.html`.
- **`PhotoDropzone`** — Drag-and-drop image upload with client-side preview and base64 validation.
- **`MatchScoreVisualizer`** — Visual 100-point breakdown of matching signals on `item.html`.
- **`LostResponseBox`** — *"Did you find this item?"* workflow on active `lost` item pages (`POST /api/items/:id/found`), allowing finders to submit location, date, details, and optional verification notes to notify the owner immediately.
- **`AdminWorkbench`** — Admin moderation workspace (`admin.html`) for reviewing pending claims side-by-side against hidden `privateDetail` and approving/rejecting handovers.

### 2. Rule-Based 100-Point Matching Engine (`FE/backend/services/matchingService.js`)
Every newly created report is automatically scored against active opposite-type reports (`lost` vs `found`) across 5 transparent signals:
1. **Category match** (up to `25` pts)
2. **Campus zone match** (up to `25` pts)
3. **Colour similarity** (up to `15` pts)
4. **Date proximity** (up to `15` pts)
5. **Keyword overlap** across item name & description (up to `20` pts)

Pairs scoring `>= 50` are persisted in the `Match` collection and promote open items to `Possible match`; strong matches (`>= 70`) trigger instant in-app and email notifications to both parties.

### 3. Interactive 13-Zone Campus Map (`FE/frontend/map.html` & `js/map.js`)
Centered on Chitkara University, Rajpura (`30.5159, 76.6601`) using Leaflet and Esri World Imagery satellite tiles (with Street view toggle and browser geolocation), displaying live report pins across **13 campus zones**:
`Edison Block`, `Picasso Block`, `Tesla Block`, `Turing Block`, `Girls Hostel Area`, `Boys Hostel Area`, `Sportorium`, `Martin Luther`, `Rockfellar`, `Square One`, `Alpha Zone`, `Omega Zone`, and `Explotorium`.

### 4. Privacy-Gated Claims & Dual Auth
- Hidden `privateDetail` fields are stripped from public API responses (`publicItem`) unless viewed by the item owner or an admin.
- Claiming a found item (`POST /api/items/:id/claims`) requires answering 4 verification prompts; approving a claim marks the item `Returned` and auto-rejects competing pending claims.
- Supports both HTTP-only JWT cookie sessions (`bcryptjs`) and Firebase Authentication token verification.

---

## Local Setup (`FE/`)

```bash
cd FE
npm install
cp .env.example .env   # Fill in MONGODB_URI, JWT_SECRET, ADMIN_* credentials
npm run build          # Builds React bundle into frontend/react/
npm start              # Starts Express API + serves frontend at http://localhost:3000
```

For detailed MVC architecture, Mongoose schemas, and REST API documentation, see [`FE/README.md`](./FE/README.md).

---

## Contributors

- **Garvit Narula** (`garvitexe101`)
- **Yuvraj Garg** (`yuvi-g`)
- **Pranjal** (`Pranjal418`)
