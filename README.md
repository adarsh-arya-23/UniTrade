# UniTrade: A Secure Campus Marketplace Architecture

## Project Overview
UniTrade is a robust, full-stack marketplace application explicitly architected to facilitate secure, trust-based commerce within verified college campus ecosystems. Engineered using a decoupled **Node.js/Express** microservice-style backend and a lightweight, vanilla **JavaScript/HTML5** frontend, the system relies on strict domain-based authentication, real-time WebSockets communication, and dynamic MongoDB aggregation pipelines to manage inventory and user reputation synchronously.

## Problem Statement
Secondary marketplaces (like Facebook Marketplace or Craigslist) lack inherent trust mechanisms and often require meeting strangers off-campus. Furthermore, existing solutions lack built-in tools tailored for students trading dorm essentials or textbooks seamlessly between classes. UniTrade resolves this by gating access via institutional `.edu` email domains and relying on an aggregated peer-to-peer Trust Score mechanic instead of relying on external shipping/delivery infrastructure.

## Key Features
* **Institutional Authentication:** Gated registration utilizing `express-validator` and regex patterns to strictly enforce `@college.edu` domain payloads, verified via cryptographic email token mechanisms (`nodemailer`, `crypto`).
* **Real-time Encrypted Chat:** High-performance, low-latency threaded messaging built on `Socket.io`, secured via custom JWT handshake middleware and dynamic room isolation.
* **Reputation Engine:** An autonomous Trust Score calculation system powered by native Mongoose `post('save')` hooks and MongoDB `$group`/`$avg` aggregation pipelines.
* **RESTful Inventory API:** Sophisticated listing queries utilizing text-indexing (`$text: { $search }`), dynamic query parameters (e.g., condition, category, price bounding), and `multipart/form-data` image processing (`multer`).
* **Frameworkless Frontend:** A high-performance, Glassmorphism-themed UI built entirely with Vanilla CSS/JS—avoiding heavy bundlers and executing core logic through a centralized `api.js` fetch wrapper.

## Tech Stack
* **Backend:** Node.js, Express.js (v5 compatible routing)
* **Database:** MongoDB, Mongoose (v7+ async hooks)
* **Real-time Engine:** Socket.io (Rooms & Broadcasters)
* **Authentication:** JSON Web Tokens (JWT), bcryptjs
* **Validation & Assets:** express-validator, multer
* **Frontend:** HTML5, CSS3 Variables (Custom Design System), Vanilla JS DOM manipulation

## System Architecture

The project strictly follows the **Controller-Service-Model** pattern to cleanly separate database operations, business logic, and transport layers.

* `app.js` is pure middleware/routing construction (allows for decoupled testing).
* `server.js` acts solely as the HTTP entry point, binding the `app` to Express and wrapping it with the `Socket.io` instance.
* `api.js` (Frontend) intercepts all HTTP requests, pulling the JWT from `localStorage` and attaching the `Authorization: Bearer` header globally.

## Folder Structure

```text
UNITRADE/
├── client/                     # Lightweight Vanilla JS Frontend
│   ├── css/
│   │   └── style.css           # Global tokens, Glassmorphism, CSS Grid
│   ├── js/
│   │   ├── api.js              # Centralized fetch wrapper & JWT interceptor
│   │   ├── app.js              # Global Auth State UI listener
│   │   ├── auth.js             # Registration & Login endpoints
│   │   ├── chat.js             # Socket.io Client Engine
│   │   └── explore.js          # Marketplace DOM hydration feed
│   └── pages/                  
│       ├── chat.html           # Live messaging UI
│       ├── dashboard.html      # Protected seller inventory UI
│       └── ...
├── server/                     # Node.js API Service
│   ├── config/
│   │   ├── db.js               # Mongoose connection
│   │   └── env.js              # Centralized environment variable singleton
│   ├── controllers/            # HTTP Request/Response handlers
│   ├── middlewares/            
│   │   ├── authMiddleware.js   # JWT route guard
│   │   └── errorHandler.js     # Global catch-all 
│   ├── models/                 # Mongoose Schemas (User, Listing, Message, Rating)
│   ├── routes/                 # Express Router definitions
│   ├── services/               # Business logic (crypto, nodemailer, multer)
│   ├── sockets/
│   │   └── chatSocket.js       # WebSocket event handlers
│   └── utils/                  # Standardized API response formatters
├── app.js                      # Express middleware stack
├── server.js                   # Entry point
└── PROJECT_LOG.md              # Detailed iterative development history
```

## Installation & Setup

1. **Clone & Install:**
   ```bash
   git clone <repo-url>
   cd UNITRADE
   npm install
   ```

2. **Configure Environment:**
   Create a `.env` file in the root directory (reference `Environment Variables` below).

3. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   *The server will boot on `http://localhost:5000`.*

4. **Run the Client:**
   No bundler required. Serve the `client/` folder utilizing any standard HTTP server (VS Code Live Server) or simply open `client/index.html` locally in a modern browser.

## Environment Variables
The application strictly enforces variable configuration through `server/config/env.js`.
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5500
MONGO_URI=mongodb+srv://<user>:<pwd>@cluster.mongodb.net/unitrade
JWT_SECRET=your_super_secret_cryptographic_key
JWT_EXPIRE=30d
ALLOWED_EMAIL_DOMAIN=@college.edu
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your_mailtrap_user
SMTP_PASS=your_mailtrap_pass
```

## API Overview
*All routes (except public `GET` methods and Authentication) require a valid `Authorization: Bearer <token>` header.*

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Registers new user; hashes password via bcrypt |
| `POST` | `/api/auth/login` | Authenticates and returns signed JWT |
| `GET` | `/api/listings` | Fetches listings (Supports complex `URLSearchParams` filters) |
| `POST` | `/api/listings` | Creates listing (Handles `multipart/form-data` via Multer) |
| `PATCH` | `/api/listings/:id` | Owner-guarded update endpoint (e.g., Mark as Sold) |
| `GET` | `/api/users/dashboard/stats` | Aggregates DB metrics for active/sold items & revenue |
| `POST` | `/api/chat/initiate` | Prevents duplicate threads; creates specific `Conversation` |
| `GET` | `/api/chat/:id/messages` | Restores historical chat payloads |

## How Real-Time Chat Works
The real-time infrastructure utilizes a hybrid approach:
1. **Initiation:** The frontend hits `/api/chat/initiate` (REST) to find or establish a specific `Conversation` document between a buyer and seller regarding a specific `Listing`.
2. **WebSocket Handshake:** `chatSocket.js` intercepts the connection utilizing `io.use()`. It extracts the JWT, verifies it utilizing our `tokenService`, and attaches the resulting `User(_id)` to the active socket context securely.
3. **Room Isolation:** Upon opening a chat in the UI, the frontend emits `join_room(conversationId)`. The server assigns the socket exclusively to that memory space.
4. **Broadcasting Engine:** When `send_message` is thrown, the Node backend actively halts to parse and explicitly `await Message.create()` into MongoDB *before* broadcasting the payload exclusively to `socket.to(conversationId).emit()`. This guarantees persistent message history without relying on transient socket memory.

## Trust Score Logic
Performance dictates that calculating averages on-the-fly during read operations is non-viable. 
UniTrade relies on **Write-Heavy / Read-Light** heuristics:
- `Rating.js` utilizes a Mongoose static method (`calculateAvgTrustScore`) embedded inside `post('save')` and `post('findOneAndDelete')` lifecycle hooks.
- Upon inserting a new rating, the database executes an asynchronous MongoDB `$group` aggregation pipeline against the target user's records.
- The arithmetic result safely overwrites the `trustScore` integer directly on the `User` document.
- Operations targeting `GET /api/users/:id` query the static integer in `O(1)` time.

## Security Considerations
1. **Route Guarding:** Endpoints are protected via `authMiddleware`, intercepting the Bearer token, verifying integrity against `JWT_SECRET`, and forcefully preventing unauthorized DB mutations.
2. **Data Sanitization:** Critical points (Auth/Register) are piped through `express-validator` to neutralize NoSQL injections prior to hitting controllers.
3. **Asset Protection:** `uploadService.js` strictly limits incoming files to `5MB` and mathematically vets MIME types (`image/jpeg`, `image/png`, `image/webp`), preventing executable code drops.
4. **Logic Fencing:** Update/Delete listing controllers read the JWT sender `_id` and securely cross-reference it against the `listing.seller` `_id` natively, rendering ID spoofing useless.

## Limitations
* **Local Storage:** Images are written via `fs` and served via `express.static('uploads')`. Scaling horizontally across multiple server instances will cause "broken image" faults since node instances do not share local filesystem volumes.
* **In-Memory Sockets:** `Socket.io` instances route locally on the active Node process, meaning multiple distributed servers would fail to broadcast correctly without a pub/sub mechanism.

## Future Improvements
* **Cloud Architecture:** Refactor `multer` to stream buffers directly to an S3 Bucket or Cloudinary URL interface.
* **Redis Pub/Sub:** Inject `@socket.io/redis-adapter` to allow WebSockets to scale gracefully across a multi-server deployment.
* **Pagination:** Implement `.skip()` and `.limit()` parameters internally in the Mongo fetch queries for infinite scrolling within the Explore feed.
