# SphereX — Sovereign Builder Identity & Earn on TEIZA

**SphereX** is a Superteam-style talent layer, bounty/hackathon/grant platform, interactive learning academy, and verifiable **`.teiza` / W3C DID Builder Passport** with **ERC-5192 Soulbound Proof-of-Work Credentials**, built natively for **TEIZA Devnet** (`Chain ID: 36854461`).

## Key Features
- **Superteam-Style Landing + Animated 4×4 Bayer Dither**: Zero-border monochrome dark/light UI with pure dither hero/band stages, interactive 72×32 dot-matrix regional hubs map, and staggered obsidian holographic showcase cards.
- **Sovereign `.teiza` Passport & SSDID Selective Disclosure**: Claim `name.teiza` → `did:teiza:name` and progress across Tier 0 (Open), Tier 1 (SSDID Verified Talent), and Tier 2 (SOVRA Consortium Ready). Zero raw PII is stored on-chain — only `bytes32` commitment hashes.
- **Verifiable Portfolio, Achievements & Certificates**: IPFS-anchored PFP & projects, `0–1000` Reputation Score, 9 auto-unlocking achievements (including `SphereX Scholar`), 16-week activity heatmap, endorsements, Hire Me *Ju'alah* requests, and downloadable/printable certificates with public `/verify/[certId]` links.
- **Zero-Yield *Ju'alah* Escrow & Detailed Listings (`/earn/[id]`)**: Supports **MYRC**, **TEIZA**, and **USDC** across all 8 builder categories (including **KOL**, **Shariah & Legal**, and **Community & Growth**), with sticky prize/deadline sidebars, tracks, judging criteria, submissions, Q&A comments, and CSV/JSON `AuditReceipt` exports.
- **SphereX Learn Academy (`/learn`, `/learn/[slug]`)**: 4 interactive TEIZA tracks (12 lessons, 16 quiz questions with explanations & retries, direct `Take Quiz` shortcuts, persistent progress, and automatic Soulbound certificate minting).
- **Beginner-Friendly Docs (`/docs`)**: 5-minute quickstart, 1-click *Add TEIZA Devnet to Wallet*, RPC copy controls, FAQ accordion, and Foundry CLI docs.

## TEIZA Devnet Parameters
- **Chain ID**: `36854461` (`0x23257bd`)
- **RPC**: `https://rpc.devnet.teiza.com`
- **Currency**: `TTT`
- **Explorer**: `https://explorer.devnet.teiza.com`
- **Docs**: `https://teiza.gitbook.io/teiza`

## Project Structure
- `contracts/` — Zero-dependency Solidity `0.8.24` Foundry suite (`SphereXIdentity`, `SphereXCredentials`, `SphereXBountyEscrow`, `MockMYRC`, `MockUSDC`, deploy script, and 20 unit/security tests).
- `web/` — Next.js 15 App Router + TypeScript + Tailwind CSS + `viem` application configured for Cloudflare Workers via `@opennextjs/cloudflare` + `wrangler`.

## Quickstart (Local Development)

### 1. Smart Contracts (Foundry)
```bash
cd contracts
forge build
forge test -vv
```

### 2. Web App (Next.js)
```bash
cd web
npm install
npm run dev
```
Open the local URL printed in the terminal (defaults to `http://localhost:3000`, or auto-increments to `3001` if occupied).

## Deploy to Cloudflare Workers

### Option A: Git Integration (Recommended)
1. Open the **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**.
2. Select **`SphereX-Protocol/SphereX`** and configure:
   - **Worker name**: `spherex` *(must match `web/wrangler.jsonc`)*
   - **Root directory**: `web`
   - **Build command**: `npm run build:cf`
   - **Deploy command**: `npx wrangler deploy`
3. *(Optional)* Add environment variables / secrets matching `web/.env.example`:
   - `PINATA_JWT` *(secret — recommended in production for global persistent IPFS pinning)*
   - `NEXT_PUBLIC_IPFS_GATEWAY`
   - `NEXT_PUBLIC_SPHEREX_IDENTITY`
   - `NEXT_PUBLIC_SPHEREX_CREDENTIALS`
   - `NEXT_PUBLIC_SPHEREX_ESCROW`
   - `NEXT_PUBLIC_MOCK_MYRC`

### Option B: CLI Deploy
```bash
cd web
npm install
npm run deploy:cf
```
Preview locally inside the Workers runtime with `npm run preview:cf`.

### Optional: Enable Global Persistence (Cloudflare D1 + R2) & Auth Hardening
SphereX runs immediately out of the box and upgrades seamlessly when you bind D1/R2 and set production secrets:

```bash
cd web

# 1. Create & initialize D1 SQLite database for shared multi-user state
npx wrangler d1 create spherex-db
npx wrangler d1 execute spherex-db --file=schema.sql

# 2. Create R2 bucket for persistent avatars & IPFS JSON manifests
npx wrangler r2 bucket create spherex-ipfs

# 3. Uncomment the `d1_databases` and `r2_buckets` blocks in web/wrangler.jsonc
#    and paste your real `database_id`.

# 4. Set session signing secret (and optional Pinata JWT)
npx wrangler secret put SESSION_SECRET
npx wrangler secret put PINATA_JWT
```
Set `REQUIRE_SIWE_AUTH=true` in Worker environment variables to enforce signed `HttpOnly` SIWE sessions on `/api/state` and `/api/ipfs/*` mutations.
