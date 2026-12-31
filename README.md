# kagitaba-kms (kagitaba.kotoba.cloud)

Hosted **KMS app** for [kagitaba](https://github.com/kotoba-lang/kagitaba) keychain
items — issues, versions, and revokes **signed access policies** (ES256 JWTs) that
authorize specific DIDs to read a `kagitaba://…` resource pattern.

- Runtime: single self-contained **Cloudflare Worker** + **Workers KV** (no external
  dispatcher, no pod, no Postgres).
- Issuer DID: `did:web:kagitaba.kotoba.cloud` — published at `/.well-known/did.json`
  with the `kagitaba-kms-1` JsonWebKey2020 verification method.
- Signing key: PKCS#8 ECDSA P-256 PEM held **only** as Worker secret
  `KMS_SIGNING_KEY_PEM`; the private key never leaves the runtime and is exported
  public-only for the DID doc.
- Policy CID: `kms-sha256-<hex>` = SHA-256 over canonical
  `{resourcePattern, recipients(sorted,deduped), issuer}` — deterministic, so
  re-issuing the same policy dedups.
- Version chain: `addRecipient` / `removeRecipient` create a new CID and mark the old
  head `supersededBy`; `getAccessPolicy` on any CID follows the chain to the head.
  `revokeAccessPolicy` tombstones a policy; revoked heads reject mutation (404).
- Auth: reads (`getAccessPolicy`, `/health`, DID doc) are public. Mutations require
  a key-attested **ES256 or Ed25519 JWT assertion** (`Authorization: Bearer <jwt>`,
  `exp - iat <= 120s`, `|iat - now| <= 60s`, exact `aud` =
  `https://kagitaba.kotoba.cloud` or `did:web:kagitaba.kotoba.cloud`, single-use `jti`
  stored in KV with `exp + 60s` TTL) signed by a pinned public key in
  `KMS_TRUSTED_ASSERTION_KEYS` (AWAI-4809). An optional same-account `AUTHN` Service
  Binding (`AUTHN_BINDING_ENABLED="true"` + non-empty `AUTHN_ALLOWED_SUBJECTS` +
  `AUTHN_VERIFY_PATH`) verifies `kotobase-authn` operator credentials internally.
  Static `ADMIN_TOKEN` is **deprecated** and disabled by default (fail-closed) unless
  `ALLOW_LEGACY_ADMIN_TOKEN="true"` is explicitly set during transition; responses
  using it emit `Deprecation: true` and `X-Kagitaba-Auth-Mode: legacy-admin-token`.
  Invalid/expired/replayed assertions never fall back to `ADMIN_TOKEN`.

## XRPC methods (prefix `cloud.kotoba.kms.`)

| NSID | Type | Description |
|------|------|-------------|
| `cloud.kotoba.kms.issueAccessPolicy`  | procedure | Issue signed policy → `policyCid` + `policyJwt` |
| `cloud.kotoba.kms.getAccessPolicy`    | query     | Retrieve head policy by any CID in its chain |
| `cloud.kotoba.kms.addRecipient`       | procedure | Add DID → new CID (version chain) |
| `cloud.kotoba.kms.removeRecipient`    | procedure | Remove DID → new CID |
| `cloud.kotoba.kms.revokeAccessPolicy` | procedure | Mark policy revoked |

```bash
curl -s https://kagitaba.kotoba.cloud/health
curl -s "https://kagitaba.kotoba.cloud/xrpc/cloud.kotoba.kms.getAccessPolicy?policyCid=kms-sha256-…"
curl -s -X POST -H "Authorization: Bearer $KMS_ASSERTION_JWT" -H 'content-type: application/json' \
  -d '{"resourcePattern":"kagitaba://vault/demo/**","recipients":["did:example:alice"]}' \
  https://kagitaba.kotoba.cloud/xrpc/cloud.kotoba.kms.issueAccessPolicy
```

### Mutation auth configuration (`AWAI-4809`)

| Binding / Var | Purpose | Default |
|---|---|---|
| `KMS_TRUSTED_ASSERTION_KEYS` | Declarative JSON array of pinned public keys (`kid`, `issuer`, `alg`: `ES256` \| `Ed25519`, one of `publicKeyJwk` / `publicKeyMultibase` / `publicKeyBase64Url`, optional `allowedMethods`, `suspended`). Rejects private key fields (`d`, `p`, `q`, `k`, PEM) fail-closed with HTTP 503 (ADR-0093). | `"[]"` |
| `JTI_REPLAY_STORE` | Optional dedicated KV namespace for single-use `jti` replay records (`exp + 60s` TTL, min 60s). Falls back to `POLICY_STORE`. | `POLICY_STORE` |
| `AUTHN` + `AUTHN_BINDING_ENABLED` | Optional same-account Cloudflare Worker Service Binding to `kotobase-authn` (`4da88288dc30d9ee257f319d3c33ecf0`). Requires non-empty `AUTHN_ALLOWED_SUBJECTS` DID allowlist. | `"false"` |
| `AUTHN_VERIFY_PATH` | Relative RPC path on `AUTHN` binding (`/...`, no `..`). | `"/rpc/verify-operator"` |
| `ALLOW_LEGACY_ADMIN_TOKEN` | Explicit transitional gate for deprecated static `ADMIN_TOKEN`. Code defaults to OFF (fail-closed) when omitted. | OFF in code (`"true"` temporarily in `wrangler.jsonc`) |

### `ADMIN_TOKEN` deprecation & cutover gate

1. Register each caller machine's public key in `KMS_TRUSTED_ASSERTION_KEYS` (and/or enable Track E1 `AUTHN` Service Binding + `AUTHN_ALLOWED_SUBJECTS`) and deploy.
2. Migrate callers to short-lived (`<=120s`) ES256/Ed25519 JWT assertions with unique `jti` per request. Confirm zero mutation responses carry `X-Kagitaba-Auth-Mode: legacy-admin-token`.
3. Set `ALLOW_LEGACY_ADMIN_TOKEN` to `"false"` in `worker/wrangler.jsonc`, deploy, and verify static bearer requests return HTTP `401` while JWT assertions succeed.
4. Remove the legacy Worker secret with `npx wrangler secret delete ADMIN_TOKEN` and record the cutover receipt under `evaluateStaticSecretElimination` (`codex:AWAI-4809`).

## Relation to kagitaba / kagi

kagitaba stays a zero-dep cljc data-model library (ADR-2607023000): no crypto, no
persistence, no network. This Worker is one of its hosted *consumers* — the enterprise
KMS surface closing ADR-2607198200's G-005/G-008 deployment-qualification gap
("policy issuance with deployment qualification"), separate from kagi's client-side
PQC custody path.

## Development

```bash
cd worker
npm install
npm run typecheck   # tsc --noEmit
npm test            # vitest run (in-process fetch handler tests)
```

## Deploy

```bash
cd worker
npx wrangler kv namespace create kagitaba-kms-policy   # paste id into wrangler.jsonc
npx wrangler secret put KMS_SIGNING_KEY_PEM            # PKCS#8 P-256 PEM
# Configure KMS_TRUSTED_ASSERTION_KEYS in wrangler.jsonc (public keys only; do not add ADMIN_TOKEN for new deploys)
npm run deploy                                         # binds kagitaba.kotoba.cloud
```

Account `network-awai` (4da88288dc30d9ee257f319d3c33ecf0), zone `kotoba.cloud`.
The custom-domain route creates its DNS record automatically on first deploy.
