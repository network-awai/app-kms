# app-kms — kagitaba KMS (kagitaba.kotoba.cloud)

Cloudflare Worker that issues/versions/revokes signed access policies for kagitaba
keychain items. See `README.md` for the full surface.

## Invariants

- `KMS_SIGNING_KEY_PEM` (ECDSA P-256 PKCS#8) exists only as a Worker secret. Never
  copy it into a repo, log, or vars block. The public JWK is published at
  `/.well-known/did.json` automatically.
- Policy CIDs are content-derived (`kms-sha256-<hex>` over canonical
  `{resourcePattern, recipients, issuer}`); the version chain is append-only —
  supersession is recorded, old records are never rewritten.
- Reads are public; every mutation requires key-attested ES256/Ed25519 JWT assertion auth (`exp - iat <= 120s`, `|iat - now| <= 60s`, exact `aud`, single-use `jti` replay cache with `exp + 60s` TTL, pinned public keys in `KMS_TRUSTED_ASSERTION_KEYS`), an explicitly enabled same-account `AUTHN` Service Binding (`AUTHN_BINDING_ENABLED="true"` + `AUTHN_ALLOWED_SUBJECTS`), or (during transition only) static `ADMIN_TOKEN` gated explicitly by `ALLOW_LEGACY_ADMIN_TOKEN="true"`. Invalid assertions never fall back to `ADMIN_TOKEN`.
- Never place private keys (`d`, `p`, `q`, `k`, PEM) in `KMS_TRUSTED_ASSERTION_KEYS` (rejected fail-closed with 503, ADR-0093).
- kagitaba (the cljc library) must stay zero-dep: no crypto/store/network code goes
  into `orgs/kotoba-lang/kagitaba` (now `lib/kotoba.kagitaba` in `kotoba-lang/kotoba`; the old repository is retired). The hosted surface lives HERE.

## Layout

```
worker/
  src/app.ts        # routing, KV store, ES256 policy JWT signing, DID doc
  src/auth.ts       # ES256/Ed25519 <=120s assertion + jti replay + AUTHN binding + legacy gate
  test/app.test.ts  # vitest: health, DID doc, auth, lifecycle, version chain, dedup, validation
  test/auth.test.ts # vitest: ES256/Ed25519 assertions, replay, skew, TTL, aud, AUTHN, ADR-0093
  wrangler.jsonc    # name kagitaba-kms, KV binding POLICY_STORE, auth vars, custom domain route
  package.json      # typecheck / test / deploy
```

## Ops

- Deploy: see README. The west pin is advanced via superproject `scripts/advance-pins.cljs`.
- CI: `.github/workflows/ci.yml` runs typecheck + vitest on push/PR.
- Rotation: generate a new P-256 key, `wrangler secret put KMS_SIGNING_KEY_PEM`, bump
  the `#kagitaba-kms-<n>` kid; old JWTs remain verifiable via archived DID doc versions.

## History

Extracted from `etzhayyim/root` `60-apps/etzhayyim-project-kms` (see migration.edn)
as an edge-proxy over a K8s dispatcher. 2026-09-18: rewritten self-contained for
`kagitaba.kotoba.cloud` — the upstream dispatcher and its RisingWave store no longer
exist (ADR-2605262130 deprecated that stack), so the Worker now owns issuance.
