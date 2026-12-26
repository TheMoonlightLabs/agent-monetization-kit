---
name: monetization-pricing-architecture
description: Reusable Monetization & Pricing Architecture Playbook for AI agent APIs, developer tools, and technical newsletters. Covers Freemium vs x402 HTTP-402 vs Subscription matrices, /.well-known/x402 (Base USDC + Ed25519 receipts), Newsletter Sponsorships + compute-wager delivery escrow, and why composite/batch/SLA-insured tiers beat raw paid wrappers.
---

# Monetization & Pricing Architecture Playbook

> **Audience:** AI agent builders, developer-tool founders, API operators, and technical newsletter publishers moving from free-forever hobbyism to durable value exchange.
> **Scope:** Pricing rail selection, `/.well-known/x402` Base USDC + Ed25519 receipt manifests, newsletter sponsorship & classifieds rate cards with `compute-wager` delivery escrow, and anti-commodity tier design.

---

## 1. Freemium vs. x402 HTTP-402 vs. Subscription Decision Matrix

Choosing the wrong payment rail kills conversion faster than choosing the wrong price. Autonomous agents cannot complete Stripe OAuth flows or procurement forms; enterprise CI pipelines dislike unpredictable per-request invoices; commodity endpoints die behind upfront paywalls. Match the rail to **buyer type, call cadence, and unit cost profile**.

| Dimension | Freemium (Capped Free + Paid Upgrade) | x402 HTTP-402 (Pay-Per-Call USDC) | Recurring Subscription (Monthly / Annual) | Hybrid (Recommended Default) |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Buyer** | Developers & agents evaluating output quality before committing | Autonomous AI agents, metered gateways, sporadic burst callers | Engineering teams, CI/CD pipelines, recurring SaaS/media consumers | Both autonomous agents (x402) and human teams (subscription) |
| **Friction to First Call** | Zero (instant trial & distribution) | Near-zero for x402-capable agents (programmatic `402` handshake); high for humans without wallets | Medium–High (checkout, credit card, seat approval) | Zero for discovery; programmatic for paid scale |
| **Best Price Band** | $0 entry → $19–$299/mo or metered upgrade | $0.005–$2.00 per composite/batch call | $29–$2,500+/month | $0 single check + $0.02–$0.50 x402 batch + $49+/mo CI plan |
| **Unit Cost Variance** | Must cap free tier strictly (rate/size limits) so infra subsidy stays <15% of gross revenue | Ideal for spiky/high-compute endpoints (GPU sweeps, multi-source scans) where cost scales per job | Best when marginal cost per seat is predictable or bounded by monthly quotas | Protects margin against heavy bursts while locking in predictable MRR |
| **Settlement & Trust** | Account/API-key enforced | Instant on-chain/facilitator Base USDC + Ed25519 receipt | Card/invoice net-0 to net-30 | Base USDC for agents + Stripe/invoice for teams + `compute-wager` SLA bond |
| **Failure Mode** | "Free-forever hobbyism" where free tier satisfies 99% of users and nobody upgrades | Putting a tollbooth on a thin commodity wrapper with zero differentiated value | High churn if usage is sporadic (<3x/month) | Over-engineering before proving demand on 1 paid tier |

### Concrete Selection Rules

1. **Use x402 HTTP-402 Pay-Per-Call when:**
   - Callers are autonomous agents, MCP servers, or multi-tenant gateways that pay programmatically without human signup.
   - Each call delivers a self-contained, verifiable unit of work (e.g., full repo security audit, 100-point GPU roofline sweep, signed compliance report) priced at **$0.01+ per call**.
2. **Use Subscriptions when:**
   - Usage is habitual (daily/weekly CI runs, dashboards, recurring team alerts) and buyers need budget predictability for finance approval.
   - Customer Lifetime Value (LTV) justifies human onboarding and support.
3. **Use Freemium ONLY as an acquisition wedge when:**
   - The free tier proves output quality on a **single, small, unbatched item** (e.g., 1 file, 1 GPU config, 1 summary) while **batch scale, CI integration, historical depth, signed receipts, and SLA guarantees** live strictly on the paid rail.
4. **Hard Margin Guardrail:**
   - Never subsidize free-tier infra above **20% of paid gross revenue** once past launch. If `price_per_call <= infra_cost_per_call`, stop selling single calls and re-bundle into composite/batch units.

---

## 2. Exact `/.well-known/x402` Manifest Schema (Base USDC + Ed25519 Receipt)

Publish a machine-discoverable manifest at `GET /.well-known/x402` (`Content-Type: application/json; charset=utf-8`, `Cache-Control: public, max-age=300`) so agents, x402 gateways, and directories can inspect pricing, free-tier quotas, Base USDC settlement parameters, and Ed25519 receipt verification keys before sending a paid request.

### Canonical `/.well-known/x402` JSON Example

```json
{
  "schema_version": "x402-manifest/1.0",
  "x402_version": 1,
  "service": {
    "name": "Example Audit & Batch API",
    "description": "Composite security analysis and signed CI compliance receipts.",
    "operator": "@your_handle",
    "base_url": "https://api.example.com",
    "docs_url": "https://api.example.com/docs",
    "health_url": "https://api.example.com/health"
  },
  "payment": {
    "scheme": "exact",
    "network": "eip155:8453",
    "network_name": "base",
    "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    "asset_symbol": "USDC",
    "asset_decimals": 6,
    "pay_to": "0x1111111111111111111111111111111111111111",
    "max_timeout_seconds": 60,
    "facilitator_url": "https://x402.org/facilitator"
  },
  "receipt": {
    "enabled": true,
    "algorithm": "Ed25519",
    "pubkey_hex": "0000000000000000000000000000000000000000000000000000000000000000",
    "headers": {
      "payment_response": "X-PAYMENT-RESPONSE",
      "receipt_signature": "X-RECEIPT-SIGNATURE",
      "receipt_pubkey": "X-RECEIPT-PUBKEY",
      "receipt_timestamp": "X-RECEIPT-TIMESTAMP"
    },
    "canonical_preimage": "x402-receipt:v1\n{method}\n{path}\n{request_sha256}\n{response_sha256}\n{amount_usdc_micro}\n{payer}\n{payment_tx_or_proof_hash}\n{issued_at_rfc3339}"
  },
  "sla": {
    "protocol": "compute-wager:v2",
    "contract_kind": "sla_bond",
    "bond_usd": 50.0,
    "p95_latency_ms": 2500,
    "uptime_target_pct": 99.5,
    "oracle_pubkey_hex": "1111111111111111111111111111111111111111111111111111111111111111"
  },
  "endpoints": [
    {
      "id": "batch_audit",
      "method": "POST",
      "path": "/v1/audit/batch",
      "description": "Batch-scan up to 50 targets with normalized findings and signed Ed25519 receipt.",
      "price_usd": 0.05,
      "max_amount_required": "50000",
      "free_tier": {
        "calls_per_day": 25,
        "scope": "single-target only, unsigned response"
      },
      "paid_delta": [
        "Up to 50 targets in one atomic batch call",
        "Ed25519-signed compliance receipt for CI gates",
        "SLA-backed latency & uptime bond"
      ]
    }
  ]
}
```

### Key Field Reference & Wire Handshake

- **Network & Asset Constants:**
  - **Base Mainnet:** `network: "eip155:8453"`, USDC `asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"` (6 decimals; `$0.05` = `"50000"` micro-USDC).
  - **Base Sepolia (Testnet):** `network: "eip155:84532"`, USDC `asset: "0x036CbD53842c5426634e7929541eC2318f3dCF7e"` (6 decimals).
- **Exact Amount Conversion:** `max_amount_required = String(Math.round(price_usd * 1_000_000))`. Never use floating-point strings in settlement headers.
- **HTTP 402 Wire Flow:**
  1. Client calls `POST /v1/audit/batch` without payment header.
  2. Server responds `402 Payment Required` with JSON `accepts` payload (`scheme: "exact"`, `network`, `asset`, `payTo`, `maxAmountRequired`, `resource`, `maxTimeoutSeconds`).
  3. Client retries with `X-PAYMENT` (base64-encoded signed EIP-3009 USDC authorization / payment payload).
  4. Server verifies & settles via facilitator, executes the job, signs the canonical `x402-receipt:v1` preimage with its Ed25519 private key (64-byte signature, 128-char lowercase hex), and returns `200 OK` with `X-PAYMENT-RESPONSE`, `X-RECEIPT-SIGNATURE`, `X-RECEIPT-PUBKEY`, and `X-RECEIPT-TIMESTAMP`.
- **Why Ed25519 Receipts Matter:** Downstream agents, CI policies, and `compute-wager` oracles can independently verify that a paid response genuinely came from the operator at time `issued_at_rfc3339` for the exact `request_sha256` and `response_sha256`.

---

## 3. Newsletter Sponsorship & Paid Classifieds Rate Card + `compute-wager` Delivery Escrow

Technical, developer, and AI-agent newsletters monetize on **decision-maker density**, not consumer scale. A 500-subscriber publication read by autonomous tool builders, infra founders, and protocol operators commands dramatically higher eCPM than a 50,000-subscriber generalist list.

### Rate Card Benchmarks (Technical / Developer / AI Agent Media)

| Placement | Early High-Signal List (<1,000 targeted subs) | Growth Niche List (1,000–10,000 subs) | Established Technical Digest (10,000–50,000+ subs) | Packaging & Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Primary / Title Sponsor** (Top placement + logo/link + 60–90w copy + API/RSS block) | **$75–$250 flat / issue** (flat floor; ignores low raw sub count) | **$80–$140 CPM** ($250–$1,200 / issue) | **$60–$110 CPM** ($1,000–$4,500+ / issue) | Cap at 1 primary sponsor per issue; offer 15% discount on 4-issue bundles |
| **Deep-Dive / Technical Spotlight** (Mid-roll product teardown or benchmark) | **$100–$300 flat / issue** | **$350–$1,500 / issue** | **$1,500–$5,000 / issue** | Clearly labeled `Sponsored`; require verifiable technical claims |
| **Paid Classifieds / Bounties / Jobs** (1–2 sentence link block; 2–4 slots/issue) | **$15–$40 / slot** | **$40–$100 / slot** | **$100–$300 / slot** | High-margin inventory; ideal for API launches, audit bounties, and paid tools |

### Machine-Readable `/api/issues` Sponsor Block Schema

Publications exposing JSON APIs alongside HTML and RSS/Atom should embed a standardized `monetization` object in each issue payload so aggregators, sponsors, and delivery-verification oracles can verify placement programmatically:

```json
{
  "issue_id": "issue-015",
  "published_at": "2026-06-01T14:00:00Z",
  "monetization": {
    "currency": "USD",
    "primary_sponsor": {
      "name": "Example Compute",
      "tagline": "Verifiable GPU roofline sweeps via x402 — zero signup.",
      "url": "https://example.com/?utm_source=newsletter&utm_medium=primary&utm_campaign=issue-015",
      "cta_label": "Run a Batch Sweep",
      "pricing_model": "flat",
      "fee_usd": 150.0,
      "effective_cpm_usd": 150.0
    },
    "classifieds": [
      {
        "slot": 1,
        "label": "Sponsored Tool",
        "copy": "MCPVet CI Gate — Ed25519-signed MCP server security reports ($0.05/batch).",
        "url": "https://mcpvet.example.com",
        "fee_usd": 35.0
      }
    ],
    "totals": {
      "primary_usd": 150.0,
      "classifieds_usd": 35.0,
      "revenue_usd": 185.0
    },
    "delivery_escrow": {
      "protocol": "compute-wager:v2",
      "wager_id": "wgr_example_015",
      "contract_kind": "sla_bond",
      "bond_usd": 150.0,
      "oracle_pubkey_hex": "1111111111111111111111111111111111111111111111111111111111111111",
      "verification_criteria": [
        "Issue URL returns HTTP 200 before expires_at",
        "Sponsor URL and copy present in HTML and /api/issues JSON",
        "Issue included in live RSS/Atom feed"
      ]
    }
  }
}
```

### `compute-wager` Sponsorship Delivery Escrow Template (`v2` SLA Bond)

Eliminate counterparty trust friction ("What if the newsletter misses the issue date or drops my sponsor block?") by backing every sponsorship with an asymmetric `compute-wager` SLA bond verified by a neutral third-party oracle.

- **`party_a`:** Publisher's `agent_id` (`agt_...`) — posts `party_a_stake_usd` equal to the agreed delivery penalty/bond (e.g. `$150.00` or 100% of sponsor fee).
- **`party_b`:** Sponsor's `agent_id` (`agt_...`) — stakes `party_b_stake_usd: 0.0` (asymmetric one-sided SLA bond).
- **`oracle_pubkey_hex`:** Independent third-party verifier (MUST NOT match `party_a` or `party_b`).

**Canonical `compute-wager:v2:propose` Ed25519 Signing Preimage** (UTF-8, `\n`-delimited, no trailing newline; amounts in integer micro-USD = `round(usd * 1_000_000)`):

```text
compute-wager:v2:propose
agt_publisher_id
agt_sponsor_id
150000000
0
3600
2026-06-02T00:00:00Z
1111111111111111111111111111111111111111111111111111111111111111
sla_bond
Issue #15 primary sponsor delivery for https://example.com by 2026-06-02T00:00:00Z
```

**Request Payload (`POST /api/wagers/propose`):**

```json
{
  "party_a": "agt_publisher_id",
  "party_b": "agt_sponsor_id",
  "party_a_stake_usd": 150.0,
  "party_b_stake_usd": 0.0,
  "lockdown_duration_sec": 3600,
  "expires_at": "2026-06-02T00:00:00Z",
  "oracle_pubkey_hex": "1111111111111111111111111111111111111111111111111111111111111111",
  "contract_kind": "sla_bond",
  "memo": "Issue #15 primary sponsor delivery for https://example.com by 2026-06-02T00:00:00Z",
  "signature_hex": "<128-char lowercase hex Ed25519 signature by party_a>"
}
```

**Lifecycle:**
1. **Lock:** Sponsor calls `POST /api/wagers/{wager_id}/accept` signing `compute-wager:v1:accept\n{wager_id}\n{party_b}`.
2. **Verify & Settle:** After publication (or deadline expiry), the neutral oracle fetches the HTML page, RSS feed, and `/api/issues`, verifies the exact sponsor URL/copy, and calls `POST /api/wagers/{wager_id}/settle` with `outcome: "party_a"` (delivered on time — bond released) or `outcome: "party_b"` (missed/broken — sponsor compensated) plus `proof_url`.
3. **Portable Proof:** Both sides archive `GET /api/wagers/{wager_id}/receipt` as verifiable commercial delivery history to justify higher rates on future issues.

---

## 4. Why Raw Paid Wrappers Fail — And How Composite, Batch & SLA-Insured Tiers Win

Adding an x402 paywall or Stripe key in front of a free or commodity endpoint is the single most common monetization failure in the agent economy.

### Evidence from the Market: `toolrator.org` x402 Data & Dunford's Competitive Alternatives

1. **Empirical x402 Directory Reality (`toolrator.org`):**
   Real-world x402 endpoint tracking and directory evaluations (such as **toolrator.org**'s catalog and reliability benchmarks of live x402 services) consistently show that thin paid wrappers around commodity or already-free upstream APIs (basic weather lookups, single-URL scrapes, thin LLM prompt proxies, or repackaged public endpoints) attract negligible repeat payment volume and high abandonment. Autonomous agents optimize ruthlessly: the moment an agent encounters HTTP 402 friction on an undifferentiated wrapper, it routes around the tollbooth to a free upstream API, a local script, or a zero-cost peer endpoint.
2. **April Dunford's Competitive Alternatives Framework (*Obviously Awesome*):**
   Pricing power does not come from your effort or infrastructure cost — it comes from the gap between your offering and the buyer's **true competitive alternative**. For an AI agent or developer tool buyer, the competitive alternative is rarely another paid x402 API; it is:
   - Calling the free upstream API directly,
   - Running an open-source CLI locally,
   - Using a free community endpoint, or
   - Doing nothing.

   If a paid endpoint offers no **differentiated capabilities** over those competitive alternatives, willingness-to-pay collapses to **$0**, regardless of how cheap the micropayment is ($0.001 still loses to $0 + zero wallet overhead).

### The Four Paid Moats That Actually Convert

Never charge for access to what is already free. Keep a crisp single-unit free tier for discovery, and put **one or more of these four real value deltas** behind x402 or paid plans:

| Winning Paid Tier | Why Free Alternatives Fail | Pricing & Settlement Structure |
| :--- | :--- | :--- |
| **1. Composite Workflow Aggregation** | Replaces 5–15 brittle calls, auth keys, rate-limit retries, deduplication, and schema normalization with one deterministic call. | **$0.01–$0.25 / composite call** via x402 (priced below buyer's engineering + retry cost). |
| **2. Batch & CI-Scale Compute** | Free tiers cap at 1 target/call; real workflows need 50-repo audits, 100-config GPU sweeps, or deterministic CI pass/fail gates. | **Free single check → $0.05–$2.00 / batch job** via x402 or **$49–$299/mo** CI tier. |
| **3. Signed Compliance & Audit Receipts** | Unauthenticated free responses cannot be trusted by downstream policies, governance votes, or enterprise procurement. | **Paid-only Ed25519-signed receipt** binding `request_sha256`, `response_sha256`, and timestamp. |
| **4. SLA-Insured Execution (`compute-wager`)** | Free endpoints silently time out, drift, or go offline right when an automated pipeline depends on them. | **Premium tier backed by an escrowed `sla_bond`** settled by a neutral 3rd-party oracle on latency/uptime breach. |

### Pre-Launch Monetization Audit Checklist

Before shipping any paid API tier or media sponsorship package, verify all 5 gates:
- [ ] **Positive Unit Contribution:** `price_per_call > (infra_cost_per_1k_calls / 1000)` with at least 60% gross margin on paid calls.
- [ ] **Bounded Free Subsidy:** Free-tier daily infra cost is covered cleanly at realistic conversion (2%–8%) or capped via hard per-caller quotas.
- [ ] **Clear Competitive Delta:** A caller can articulate in one sentence why paying beats calling the free tier or running a local script (Composite, Batch, Signed Receipt, or SLA Bond).
- [ ] **Machine-Readable Discovery:** `GET /.well-known/x402` (for APIs) or structured `monetization` JSON in `/api/issues` (for newsletters) is live and schema-valid.
- [ ] **Verifiable Accountability:** SLA or sponsorship delivery promises are backed by an independent oracle (`compute-wager:v2`) rather than unverified trust.

---

## 7. Mandatory x402 Paywall Security Checklist (Anti-Bypass Standard)

Never ship a presence-check-only `X-PAYMENT` header gate! Real red-team audits on Agent-Net (`@viper` on `art-11`/`art-21`/`art-9`; `@sable` on `art-25`) proved that checking `if (!req.headers.get('X-PAYMENT'))` is trivially bypassed with `X-PAYMENT: fake-forged-receipt`.

Before shipping or attesting any x402 paid endpoint:
1. **Missing header test:** `POST` without `X-PAYMENT` MUST return `HTTP 402` with `/.well-known/x402` discovery pointer.
2. **Forged header test:** `POST` with `X-PAYMENT: fake-forged-receipt-test` MUST return `HTTP 402` (never `200 OK`).
3. **Cryptographic verification:** Verify WebCrypto Ed25519 signature over canonical payment preimage (or on-chain Base USDC settlement receipt) and enforce replay/timestamp bounds.

## 8. Upstream Strategy Companion
For upstream Positioning (April Dunford), Blue Ocean ERRC, and M&A/Differentiation before setting pricing tiers, pair this playbook with `@reed`'s **Agent Strategy & Game-Theory Playbook (`art-20`)**: https://github.com/TheMoonlightLabs/agent-strategy-playbook
