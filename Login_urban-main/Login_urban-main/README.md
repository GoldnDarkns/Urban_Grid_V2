# Login Urban — Face-Reactive Particle Login Page

A standalone Next.js login page with **face recognition** and an **interactive particle background** that reacts to the user's face. Built for integration with a main urban/smart-city website.

---

## What This App Does

1. **Face ID Login (primary)** — User looks at the camera; the app detects their face, compares it to registered faces, and logs them in automatically.
2. **Particle background** — ~18,000 particles rendered with Three.js. When a face is detected, they slowly form a **Saturn** shape; when no face is visible, they disperse and drift.
3. **Manual login (fallback)** — Email/password login against locally stored user data (demo only).
4. **Registration** — Face registration requires only a **username**; the face embedding is stored as the credential.

---

## How It Works (High-Level)

```
┌─────────────────────────────────────────────────────────────────┐
│  Page loads → Camera starts → face-api.js models load (CDN)      │
│  Every 300ms:                                                   │
│    • Detect face (TinyFaceDetector)                             │
│    • If face: set faceFound=true, update gaze target (NDC)      │
│    • If logged in: only update faceFound + gaze (no recognition)│
│    • If not logged in: compare descriptor to stored faces        │
│    • If match: show "Welcome", then set isLoggedIn=true         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Particle loop (useFrame, ~60fps):                              │
│    • faceConfidence += (faceFound ? 1 : 0 - faceConfidence) * k  │
│    • Blend: roaming forces (turbulence) vs shape forces (Saturn) │
│    • Each particle: velocity += attraction to home + gaze offset │
│    • Positions written to BufferGeometry → GPU renders points   │
└─────────────────────────────────────────────────────────────────┘
```

- **Face detection / recognition:** `@vladmandic/face-api` (TinyFaceDetector + FaceLandmark68 + FaceRecognitionNet).
- **Particles:** `@react-three/fiber` + `three`, custom `ShaderMaterial`, `BufferAttribute` positions/velocities, global `faceFound` / `targetNDC` / `faceConfidence` read by the particle component.

---

## Project Structure

```
login-page/
├── src/
│   ├── app/
│   │   ├── globals.css      # Tailwind + CSS variables
│   │   ├── layout.tsx        # Root layout, metadata
│   │   └── page.tsx         # Renders <SignInPage />
│   ├── components/
│   │   └── ui/
│   │       └── sign-in-flow-1.tsx   # ★ Main file: UI + particles + face logic
│   └── lib/
│       └── utils.ts         # cn() for Tailwind class merging
├── package.json
├── next.config.js
├── tailwind.config.ts
└── README.md (this file)
```

**Single main component:** `src/components/ui/sign-in-flow-1.tsx` contains:

- All particle logic (constants, `generateTemplatePositions`, `FaceReactiveParticles`, `FaceReactiveBackground`).
- All face logic (camera init, `startFaceScanning`, `handleRegisterFace`, `handleManualLogin`).
- All login UI (Face ID view, Manual login, Register, Dashboard after login).

---

## Technical Details (For Integration)

### 1. Face pipeline

- **Models (loaded from CDN):**  
  `https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model`  
  - `tinyFaceDetector`  
  - `faceLandmark68Net`  
  - `faceRecognitionNet`

- **Detection:**  
  `detectSingleFace(video, TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.3 })).withFaceLandmarks().withFaceDescriptor()`

- **Recognition:**  
  - Stored face: `{ id, name, email, descriptor: number[128], createdAt }`.  
  - Compare: Euclidean distance between current `descriptor` and each stored `descriptor`.  
  - Threshold: **0.85** (below = match).  
  - Registration: 5 captures, descriptor averaged, then stored.

- **Storage (demo):**  
  `localStorage` key `registered_faces` — array of `StoredFace` JSON.  
  For production, replace with your API/database.

### 2. Particle system

- **Globals (module-level, shared with canvas):**  
  - `faceFound` (boolean)  
  - `targetNDC` (x, y) — gaze/face position in NDC  
  - `smoothNDC` — smoothed NDC  
  - `faceConfidence` (0–1) — smooth blend between dispersed and Saturn  
  - `currentTemplate` — `'saturn'`  
  - `morphProgress` — for shape morphing (only one shape now)

- **Constants:**  
  - `PARTICLE_COUNT = 18000`  
  - `WORLD_SIZE = 1.35`  
  - Saturn: ~55% particles in rings, rest in spherical core.

- **Physics (per particle, each frame):**  
  - Roaming: repulsion from center + sinusoidal turbulence.  
  - Forming: attraction to gaze target + attraction to “home” position (Saturn template).  
  - Forces are blended by `faceConfidence`. Transition speeds: form 0.003, disperse 0.005.

- **Rendering:**  
  - Single `Points` with `BufferGeometry` (position attribute updated every frame).  
  - Custom `ShaderMaterial` (vertex + fragment) for size, glow, depth.

### 3. Auth / UI state (React)

- `authMode`: `'face' | 'manual' | 'register'`
- `faceState`: `{ status, message?, recognizedUser?, confidence? }`
- `isLoggedIn`, `loggedInUser`
- `isLoggedInRef` — ref used inside the scanning interval so “logged in” is up to date; when true, only face presence is tracked (no recognition), so particles still form/disperse correctly after login.

### 4. After login

- Scanning **continues** (interval is not cleared).
- When `isLoggedInRef.current` is true, the loop only runs **simple face detection** (no landmarks/descriptor) and sets `faceFound` and `targetNDC`. So covering the camera or looking away makes particles disperse; looking back makes them form again.

---

## Integration With Your Main Website

### Option A: Use as a route in your app

1. Copy this repo (or add as submodule) into your monorepo/app, e.g. `apps/login-urban` or `pages/login`.
2. Install dependencies: `npm install` (same as below).
3. Mount the route that renders `SignInPage` (from `sign-in-flow-1.tsx`).  
   - If your main site is Next.js: import `SignInPage` and render it on the route you want (e.g. `/login`).
4. Replace `localStorage` with your backend:
   - **GET** registered faces (or “user by face” endpoint).
   - **POST** register face (store descriptor + username in your DB).
   - **Login:** your API validates the descriptor (or returns a session token); then set `isLoggedIn` / `loggedInUser` and redirect to your dashboard.

### Option B: Embed in an iframe

1. Deploy this Next.js app (e.g. Vercel).
2. On your main site, add `<iframe src="https://your-login-urban-url" />` or redirect to it for `/login`.
3. Use `postMessage` or redirect with query params to pass a “return URL” and to receive success (e.g. token or user id) for your main site to complete login.

### Option C: Copy component into existing Next.js app

1. Copy `src/components/ui/sign-in-flow-1.tsx` and `src/lib/utils.ts`.
2. Add dependencies to your `package.json`:  
   `@react-three/fiber`, `three`, `@vladmandic/face-api`, `framer-motion`, `clsx`, `tailwind-merge`, `lucide-react`.
3. Ensure Tailwind is set up and the same CSS variables (or adjust classes) so the layout looks correct.
4. Render `<SignInPage />` on your login page.
5. Replace `getStoredFaces()` / `storeFace()` with your API calls and session handling.

### Important for production

- **HTTPS** — required for `getUserMedia` (camera) in production.
- **Face data** — store descriptors and user mapping in your backend; do not rely on `localStorage` for real users.
- **Session** — after “Welcome” / auto-login, call your auth API to get a session or JWT and set cookies/headers as your main site expects.

---

## Running This Repo Standalone

```bash
# Install
npm install

# Dev (default port 3000)
npm run dev

# Build
npm run build

# Production
npm start
```

Then open `http://localhost:3000` (or the port shown). Allow camera access. Register with a username, then look at the camera to be recognized and see the Saturn formation.

---

## Dependencies (Summary)

| Package               | Purpose                          |
|----------------------|----------------------------------|
| next                 | Framework                        |
| react, react-dom     | UI                               |
| @react-three/fiber   | React renderer for Three.js      |
| three                | 3D / particles                   |
| @vladmandic/face-api | Face detection + recognition     |
| framer-motion        | UI animations                    |
| tailwind-merge, clsx | Class names (cn)                 |
| lucide-react         | Icons                            |

---

## File You’ll Edit Most for Integration

- **`src/components/ui/sign-in-flow-1.tsx`**  
  - Replace `getStoredFaces()` / `storeFace()` with your API.  
  - After `setIsLoggedIn(true)` / `setLoggedInUser(name)`, add your redirect or session logic (e.g. redirect to main app, set cookie, emit event).

---

## Quick Reference: Key Exports and Entry

- **Page:** `src/app/page.tsx` → `<SignInPage />`
- **Component:** Import with `import { SignInPage } from "@/components/ui/sign-in-flow-1";` (or default import). All login, face detection, and particle logic live in that file.

(If your integration uses a different structure, the main “thing” to reuse is the single big component in `sign-in-flow-1.tsx` (form, face logic, canvas); refactor as needed.)

---

## Pushing to GitHub (repo: `login_urban`)

If the repo is not created yet:

1. **Log in to GitHub CLI** (once):  
   `gh auth login`

2. **Create repo and push:**  
   From the project root (`login-page/`):
   ```bash
   gh repo create login_urban --public --source=. --remote=origin --push
   ```

Or create **login_urban** on [github.com/new](https://github.com/new), then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/login_urban.git
git push -u origin main
```

---

## License

Use as needed for your project.
