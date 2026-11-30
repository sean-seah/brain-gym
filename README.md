# 🧠 Brain Gym · Pixel Pals

Focus-and-memory games for kids aged 5–10, built with React + TypeScript + Vite, with Firebase for
the backend. Each game trains one skill and has its own leaderboard, so every age group has a fair
shot at #1.

| Zone | Game | Ages | Skill trained | Score |
| --- | --- | --- | --- | --- |
| 🌱 Junior | 🥚 Digi-Peek Grid (3×3 / 4×3) | 5–7 | Spatial recall & visual scanning | (Pairs × 100) + 200 time bonus − wrong flips × 10 |
| 🌱 Junior | 🐉 Evolve Chain | 6–8 | Sequential working memory | (Longest chain × 150) + speed bonus |
| 🌱 Junior | 🔍 Spot the Swap | 6–9 | Sustained attention & change detection | Rounds × (200 + speed) × streak multiplier |
| 🚀 Pro | 📡 1-Back Radar | 7–10 | Working-memory updating & impulse control | (Hits × 100) − (false taps × 50) |
| 🚀 Pro | 🎯 Digi-Distractor | 8–10 | Selective attention & ignoring distractions | (Targets × 250) + clean sweep 500 + streak bonus |
| 🚀 Pro | 🌀 Reverse Warp | 8–10 | Cognitive flexibility & mental manipulation | (Path length² × 100) + perfect bonus |

- **Characters:** the original "Pixel Pals" emoji cast (`src/games/pals.ts`). No third-party
  franchise artwork is used. The `Digimon/` reference folder is git-ignored and must not be published.
- **Leaderboards:** Top 10 per game (and per board size) plus "Your Best Runs" (personal top 3).
- **Sound:** synthesised with Web Audio (`src/games/engine/sound.ts`), with a mute toggle in the header.
- **Auth:** Firebase Authentication: Email/Password and Google Sign-in
- **Data:** Cloud Firestore (`(default)` database) stores player profiles, scores and leaderboards

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
```

## Firebase setup

| Item | Value |
| --- | --- |
| Project | `ai-trip-planner-33eb1` (see `.firebaserc`) |
| Web app | "Brain Gym", App ID `1:143506685113:web:ebede188b560c010306f68` |
| SDK init | `src/lib/firebase.ts` |
| Auth providers | `firebase.json` → `auth.providers` |
| Security rules | `firestore.rules` |
| Composite indexes | `firestore.indexes.json` |

Deploy config changes with the Firebase CLI:

```bash
npx -y firebase-tools@latest deploy --only firestore   # rules + indexes
npx -y firebase-tools@latest deploy --only auth        # sign-in providers
```

Before running `deploy --only auth`, replace the `supportEmail` placeholder in `firebase.json` with
the project owner's email (shown on Google's sign-in consent screen). Don't commit the real address.

> ⚠️ `firestore.rules` is the rule set for the project's whole `(default)` database. Deploying it
> replaces any rules another app in this project relies on.

### Data model

- `users/{uid}`: `displayName`, `photoURL`, `createdAt`, `updatedAt`. Private to the owner.
- `scores/{autoId}`: `uid`, `displayName`, `game`, `level`, `score`, `moves`, `durationSec`, `createdAt`.
  Readable by any signed-in user (leaderboard); create-only and immutable.

### Local emulators (optional)

Create `.env.local` with `VITE_USE_EMULATORS=true`, then run
`npx -y firebase-tools@latest emulators:start --only auth,firestore` alongside `npm run dev`.

## Deploying the site

Live at **https://brain-gym-33eb1.web.app** (Firebase Hosting site `brain-gym-33eb1`, separate from
the project's default site).

```bash
npm run build
npx -y firebase-tools@latest deploy --only hosting
```

If you add another domain, list it in `firebase.json` → `auth.providers.googleSignIn.authorizedRedirectUris`
and redeploy auth (or add it under **Authentication → Settings → Authorized domains**) so Google
Sign-in works there.
