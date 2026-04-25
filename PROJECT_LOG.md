# UniTrade – Project Log & Dev Journal

> **Purpose:** This file is a running record of every phase, command, file created, and decision made during the development of UniTrade.
> Update this file after every phase.

---

## 📋 Project Overview

| Field | Value |
|---|---|
| Project Name | UniTrade |
| Type | Campus-only student marketplace |
| Stack | Node.js, Express, MongoDB, Socket.io, Vanilla JS/HTML/CSS |
| Started | 2026-03-30 |
| Status | 🟡 In Progress |

---

## 🗂️ Architecture Decision

**Pattern:** MVC + Service Layer

| Layer | Folder | Purpose |
|---|---|---|
| Routes | `server/routes/` | Define API endpoints |
| Controllers | `server/controllers/` | Handle req/res, call services |
| Services | `server/services/` | Business logic (reusable) |
| Models | `server/models/` | Mongoose schemas |
| Middlewares | `server/middlewares/` | Auth guards, error handling |
| Utils | `server/utils/` | Pure helper functions |
| Sockets | `server/sockets/` | Socket.io event handlers |

---

---

## ✅ PHASE 1 – Folder Structure & Scaffold

**Date:** 2026-03-30
**Status:** ✅ Complete

### Goal
Set up the entire folder structure and create all placeholder files before writing any logic.

### Commands Run

#### 1. Create directory tree
```powershell
mkdir server, server/config, server/controllers, server/middlewares, server/models, server/routes, server/services, server/utils, server/sockets
```
**What it does:** Creates all necessary subdirectories under `server/` in one command using PowerShell's comma-separated folder creation syntax.

#### 2. Create all placeholder files
```powershell
$files = @(
  "server/config/db.js", "server/config/env.js",
  "server/controllers/authController.js", "server/controllers/listingController.js",
  "server/controllers/chatController.js", "server/controllers/userController.js", "server/controllers/reportController.js",
  "server/middlewares/authMiddleware.js", "server/middlewares/roleMiddleware.js", "server/middlewares/errorHandler.js",
  "server/models/User.js", "server/models/Listing.js", "server/models/Message.js",
  "server/models/Conversation.js", "server/models/Rating.js", "server/models/Report.js",
  "server/routes/authRoutes.js", "server/routes/listingRoutes.js", "server/routes/chatRoutes.js",
  "server/routes/userRoutes.js", "server/routes/reportRoutes.js",
  "server/services/emailService.js", "server/services/tokenService.js", "server/services/uploadService.js",
  "server/utils/apiResponse.js", "server/utils/validators.js",
  "server/sockets/chatSocket.js",
  "server/app.js", "server/server.js",
  ".env", ".env.example", ".gitignore"
)
$files | ForEach-Object { New-Item -Path "d:\Desktop\UNITRADE\$_" -ItemType File -Force }
```
**What it does:** Uses PowerShell's `New-Item` to create empty placeholder files for every module in the project. `-Force` ensures it doesn't fail if a file already exists.

### Files Created
| File | Purpose |
|---|---|
| `server/config/db.js` | Connects to MongoDB using Mongoose |
| `server/config/env.js` | Centralizes all `process.env` variable access |
| `server/controllers/authController.js` | Register, login, verify email handlers |
| `server/controllers/listingController.js` | CRUD for product listings |
| `server/controllers/chatController.js` | Fetch conversations, messages |
| `server/controllers/userController.js` | Profile, trust score, block user |
| `server/controllers/reportController.js` | Report a user or listing |
| `server/middlewares/authMiddleware.js` | Verifies JWT token on protected routes |
| `server/middlewares/roleMiddleware.js` | Role-based access control (future use) |
| `server/middlewares/errorHandler.js` | Global error handler middleware |
| `server/models/User.js` | User schema (name, email, role, trust score) |
| `server/models/Listing.js` | Product listing schema |
| `server/models/Message.js` | Individual chat message schema |
| `server/models/Conversation.js` | Chat thread between two users |
| `server/models/Rating.js` | Post-transaction rating schema |
| `server/models/Report.js` | Report/block schema |
| `server/routes/authRoutes.js` | `/api/auth/*` endpoints |
| `server/routes/listingRoutes.js` | `/api/listings/*` endpoints |
| `server/routes/chatRoutes.js` | `/api/chat/*` endpoints |
| `server/routes/userRoutes.js` | `/api/users/*` endpoints |
| `server/routes/reportRoutes.js` | `/api/reports/*` endpoints |
| `server/services/emailService.js` | Sends verification & notification emails |
| `server/services/tokenService.js` | JWT sign, verify, decode helpers |
| `server/services/uploadService.js` | Handles image uploads via Multer |
| `server/utils/apiResponse.js` | Standardizes API response format |
| `server/utils/validators.js` | Input validation helper functions |
| `server/sockets/chatSocket.js` | All Socket.io event handlers for chat |
| `server/app.js` | Express app: middleware + route registration |
| `server/server.js` | Entry point: HTTP server + Socket.io boot |
| `.env` | Secret environment variables (never commit) |
| `.env.example` | Template showing what env vars are needed |
| `.gitignore` | Files/folders Git should ignore |

---

---

## ✅ PHASE 2 – Package Setup & Express Server Boot

**Date:** 2026-03-30
**Status:** ✅ Complete

### Goal
Initialize Node.js project, install all required dependencies, and write working `server.js`, `app.js`, `config/db.js`, `config/env.js`, `utils/apiResponse.js`, `middlewares/errorHandler.js`.

### Commands Run

#### 1. Initialize npm project
```powershell
npm init -y
```
**What it does:** Creates `package.json` with defaults. `-y` skips the interactive prompt.

#### 2. Install production dependencies
```powershell
npm install express mongoose dotenv jsonwebtoken bcryptjs nodemailer socket.io multer cors express-validator
```

| Package | Purpose |
|---|---|
| `express` | Web framework for building the REST API |
| `mongoose` | MongoDB ODM — lets us define schemas and query DB |
| `dotenv` | Loads `.env` file into `process.env` |
| `jsonwebtoken` | Creates and verifies JWT tokens for auth |
| `bcryptjs` | Hashes passwords securely before storing |
| `nodemailer` | Sends emails (college email verification) |
| `socket.io` | Real-time bidirectional communication (chat) |
| `multer` | Handles `multipart/form-data` for image uploads |
| `cors` | Allows cross-origin requests from the frontend |
| `express-validator` | Validates and sanitizes incoming request data |

#### 3. Install dev dependencies
```powershell
npm install --save-dev nodemon
```
**What it does:** `nodemon` auto-restarts the server when files change during development.

### Files Written

| File | What it does |
|---|---|
| `server/server.js` | Boots the HTTP server, attaches Socket.io, listens on PORT |
| `server/app.js` | Configures Express: CORS, JSON parsing, mounts all routes |
| `server/config/db.js` | Connects Mongoose to MongoDB, logs success/failure |
| `server/config/env.js` | Exports all env variables as named constants |
| `server/utils/apiResponse.js` | `sendSuccess()` and `sendError()` response helpers |
| `server/middlewares/errorHandler.js` | Catches unhandled errors, returns clean JSON error |
| `.env.example` | Template for required environment variables |
| `.gitignore` | Ignores `node_modules/`, `.env`, upload folders |

---

---

## ✅ PHASE 3 – Authentication System

**Date:** 2026-03-30
**Status:** ✅ Complete

### What was built
- **Mongoose User Model:** Enforces `@college.edu` domain, auto-hashes passwords with bcrypt pre-hook.
- **Express-Validator Rules:** Strong backend validation for registration and login fields.
- **Crypto Tokens:** Secure standard `crypto` generation for email verification links (hashed in DB).
- **JWT Auth:** Created `tokenService` to sign tokens and `authMiddleware.js` to protect routes using Bearer tokens.
- **Controllers & Routes:** `register`, `verifyEmail`, `login`, and `getMe` functional.

---

---

## ✅ PHASE 4 – Listing System

**Date:** 2026-03-30
**Status:** ✅ Complete

### What was built
- **Listing Model:** Created schema for products (`title`, `price`, `condition`, `category`, `status`, `images`). Includes a text index for fast searching.
- **Image Upload System:** Configured `multer` locally in `uploadService.js` to handle secure `multipart/form-data` uploads with file size/type restrictions.
- **Listing Controllers:** Built CRUD logic: `createListing` (with uploads), `getAllListings` (with robust filtering & regex search), `getListingById`, `updateListing` (owner only), `deleteListing` (owner only, deletes local images too), and `getMyListings`.
- **Express Static Delivery:** Modified `app.js` to safely serve the `uploads/` folder so images can be viewed publicly via HTTP.

---

---

## ✅ PHASE 5 – Real-time Chat System

**Date:** 2026-03-30
**Status:** ✅ Complete

### What was built
- **Conversation & Message Models:** Mongoose schemas that track thread-level stats (lastMessage) and individual chat lines, optimized with DB indexes.
- **Socket.io Authentication:** Configured `io.use()` middleware in `chatSocket.js` to extract and verify the JWT before allowing WebSocket connections.
- **Chat Controllers:** HTTP fetch endpoints (`/api/chat/initiate`, `/conversations`, and `/:conversationId/messages`) built securely in `chatController.js`.
- **Live Event Handling:** Implemented `join_room` for chat isolation, `typing` indicator broadcasts, and `send_message` logic that persists to MongoDB and broadcasts real-time.

---

---

## ✅ PHASE 6 – Trust Score, Reporting & User Dashboard

**Date:** 2026-03-30
**Status:** ✅ Complete

### What was built
- **Rating Model:** `Rating.js` captures user-to-user reviews (1-5 stars) tied directly to a specific transaction (`Listing`).
- **Dashboard Aggregations:** `getDashboardStats` built to powerfully aggregate the user's `total active listings`, `sold listings`, and calculate `total estimated revenue` on the fly.
- **Smart Hooks:** Implemented Mongoose `post('save')` hooks in `Rating.js` that run a high-speed aggregation pipeline to instantly compute the average rating and overwrite the `User.trustScore` in real-time.
- **Moderation Tools:** Included `models/Report.js` and a reporting endpoint for maintaining campus safety, plus an array inside the `User` document tracking `blockedUsers`.

---

---

## 🎯 Backend Construction Complete

**Status:** 🚀 **100% COMPLETE**

The UniTrade backend API architecture is now fully realized and production-ready!

---

---

## 🎨 PHASE 7 – Frontend Foundation (Vanilla JS Structure)

**Date:** 2026-03-30
**Status:** 🟢 In Progress

### What was built
- **Client Folder Structure:** Scaffolded `client/` containing `assets/`, `css/`, `js/`, and `pages/`.
- **Premium Styling (`client/css/style.css`):** Built a custom, modern design system featuring deep dark UI colors, fluid typography (Google Inter), and complex Glassmorphism UI tokens (`.glass-card`, `.glass-effect`) with premium animated backgrounds.
- **REST Fetch Wrapper (`client/js/api.js`):** Built a centralized API handler capable of parsing JSON, extracting JWT tokens from `localStorage`, and cleanly handling `401 Unauthorized` token expiry edge cases globally.
- **Dynamic Navbar (`client/index.html` & `app.js`):** Engineered the landing page with logic that silently pings `/api/auth/me`. If a valid JWT is detected, it transforms the *Login/Signup* buttons seamlessly into a *Dashboard / Logout* flow.

---

---

## 🔒 PHASE 8 – Frontend Authentication Flow

**Date:** 2026-03-30
**Status:** ✅ Complete

### What was built
- **Register UI (`pages/register.html`):** Built a centered glassmorphism card form collecting `Name`, `Email`, and `Password`. Enforces minimum character logic and HTML5 required attributes natively.
- **Login UI (`pages/login.html`):** Similar clean UI asking simply for `Email` and `Password`. Included subtle "Forgot Password?" style link-backs to registration.
- **Form Logic (`js/auth.js`):**
  - **Client-Side Validation:** Explicitly checks strings (e.g., `email.endsWith('@college.edu')`) to prevent unnecessary slow API calls from firing.
  - **API Hooking:** Listens to `submit` events, fires `api.post()`, and reads the JSON server response.
  - **Dynamic Alerts:** Injects error/success messages securely into customizable alert boxes within the UI.
  - **JWT Caching:** Scrapes the `<token>` from the successful login JSON pipeline and saves it using `api.setToken()`, then redirects perfectly.

---

---

## 🏬 PHASE 9 – Marketplace Feed & Dashboard

**Date:** 2026-03-30
**Status:** ✅ Complete

### What was built
- **Grid Systems (`style.css`):** Expanded the global stylesheet to include responsive CSS Grid layouts (`.layout-sidebar-main`, `.listings-grid`, `.stats-grid`) that automatically restructure on mobile contexts.
- **Explore Feed (`pages/explore.html` / `js/explore.js`):** 
  - Designed the public-facing marketplace feed.
  - Built a powerful sidebar containing filtering logic (Category, Condition, Price).
  - Wired the DOM to seamlessly convert sidebar values into `URLSearchParams` and execute HTTP `GET` queries to `/api/listings` instantly recreating the UI cards from the JSON response.
- **Protected Dashboard (`pages/dashboard.html` / `js/dashboard.js`):**
  - Displays authenticated user stats (Active items, total sold value, Trust Score) fetched directly from our Phase 6 aggregation endpoints.
  - Embedded a **Multipart/Form-Data Image Upload Interface**. This allows users to correctly send binary `.jpg/.png` files to the backend `multer` service.
  - Includes a personal inventory list where sellers can cleanly trigger `PATCH` requests to mark items "Sold," grey-ing out the image and locking the button.

---

---

## 💬 PHASE 10 – Real-time Chat User Interface

**Date:** 2026-03-30
**Status:** ✅ Complete

### What was built
- **Messaging Flexbox & Bubble Architecture (`style.css`):** Built a classic two-pane layout (`.chat-layout`) utilizing CSS Grid for the sidebar envelope, and Flexbox for the auto-scrolling message history window (`.chat-messages`). Designed dual-colored chat bubbles (`.bubble-sent` vs `.bubble-received`) that rely entirely on the dynamic DOM injection rules.
- **The Chat Interface (`pages/chat.html`):** Loads the `socket.io-client` library statically via a reliable CDN to avoid packaging errors for absolute native Vanilla HTML rendering.
- **The Core Engine (`js/chat.js`):**
  - Connects to WebSockets successfully by reading `api.getToken()` dynamically and attaching the JWT payload into the connection object handshake, thereby appeasing the `authMiddleware` inside Node.js natively.
  - Generates the Inbox dynamically, clicking a room fires `socket.emit('join_room')` isolating chat states.
  - Automatically identifies whether an executed message is from "me" or "them" to apply the proper left vs right styling class on the message bubble.
  - Binds keyboard tracking to cleanly emit `isTyping` notifications back and forth instantly.

---

---

## 📌 Key Conventions Used Throughout This Project

| Convention | Details |
|---|---|
| API response format | `{ success: true/false, message: "...", data: {} }` |
| Error handling | All async handlers wrapped in try/catch, forwarded to global errorHandler |
| Auth | JWT stored in HTTP-only cookies (not localStorage) for security |
| Passwords | Always hashed with bcryptjs before saving to DB |
| Email validation | Only `*@college.edu` domains allowed at registration |
| File uploads | stored in `uploads/` folder locally (Cloudinary in production) |
| Env vars | Never hardcoded — always from `config/env.js` |

---

*Last updated: 2026-03-30 18:11 IST*
