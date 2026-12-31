import { beforeEach, describe, expect, it } from "vitest";
import worker from "../src/app.ts";
import {
  authorizeMutation,
  JTI_REPLAY_PREFIX,
  resetReplayCacheForTests,
  type AuthEnv,
} from "../src/auth.ts";

// ---- test helpers ----

interface KvPutRecord {
  key: string;
  value: string;
  options?: KVNamespacePutOptions;
}

function kvSpy(): { kv: KVNamespace; puts: KvPutRecord[]; entries: Map<string, string> } {
  const entries = new Map<string, string>();
  const puts: KvPutRecord[] = [];
  const kv = {
    async get(key: string, opts?: unknown) {
      const v = entries.get(key);
      if (v === undefined) return null;
      const t = typeof opts === "string" ? opts : (opts as { type?: string } | undefined)?.type;
      return t === "json" ? JSON.parse(v) : v;
    },
    async put(key: string, value: string, options?: KVNamespacePutOptions) {
      entries.set(key, value);
      puts.push({ key, value, options });
    },
    async delete(key: string) {
      entries.delete(key);
    },
  } as unknown as KVNamespace;
  return { kv, puts, entries };
}

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function base58btcEncode(bytes: Uint8Array): string {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let out = "";
  while (n > 0n) {
    out = B58[Number(n % 58n)] + out;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    out = "1" + out;
  }
  return out;
}

function b64uEncode(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64uJson(obj: Record<string, unknown>): string {
  return b64uEncode(new TextEncoder().encode(JSON.stringify(obj)));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function compressP256Uncompressed(uncompressed: Uint8Array): Uint8Array {
  if (uncompressed.length !== 65 || uncompressed[0] !== 0x04) {
    throw new Error("Expected 65-byte uncompressed P-256 point");
  }
  const out = new Uint8Array(33);
  out[0] = (uncompressed[64] & 1) === 1 ? 0x03 : 0x02;
  out.set(uncompressed.subarray(1, 33), 1);
  return out;
}

const DASH5 = "-".repeat(5);
const pemWrap = (body: string) =>
  `${DASH5}BEGIN PRIVATE KEY${DASH5}\n${body}\n${DASH5}END PRIVATE KEY${DASH5}\n`;

async function genEs256KeyPair() {
  const pair = (await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  const publicJwk = (await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey;
  const privateJwk = (await crypto.subtle.exportKey("jwk", pair.privateKey)) as JsonWebKey;
  const rawPub = new Uint8Array((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer);
  const compressed = compressP256Uncompressed(rawPub);
  const multibase = `z${base58btcEncode(Uint8Array.from([0x80, 0x24, ...compressed]))}`;
  const pkcs8 = new Uint8Array((await crypto.subtle.exportKey("pkcs8", pair.privateKey)) as ArrayBuffer);
  const pem = pemWrap(btoa(String.fromCharCode(...pkcs8)).replace(/(.{64})/g, "$1\n"));
  return { pair, publicJwk, privateJwk, rawPub, multibase, pem };
}

async function genEd25519KeyPair() {
  const pair = (await crypto.subtle.generateKey(
    { name: "Ed25519" },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  const publicJwk = (await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey;
  const rawPub = new Uint8Array((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer);
  const multibase = `z${base58btcEncode(Uint8Array.from([0xed, 0x01, ...rawPub]))}`;
  const rawB64u = b64uEncode(rawPub);
  return { pair, publicJwk, rawPub, multibase, rawB64u };
}

async function signJwt(
  alg: "ES256" | "EdDSA" | "Ed25519",
  privateKey: CryptoKey,
  headerOverrides: Record<string, unknown>,
  payloadOverrides: Record<string, unknown>,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { typ: "JWT", alg, ...headerOverrides };
  const payload = {
    iss: "did:web:bot.awai.network",
    aud: "https://kagitaba.kotoba.cloud",
    iat: now,
    exp: now + 60,
    jti: `jti-${crypto.randomUUID()}`,
    ...payloadOverrides,
  };
  const h = b64uJson(header);
  const p = b64uJson(payload);
  const input = new TextEncoder().encode(`${h}.${p}`);
  const sigAlg = alg === "ES256" ? ({ name: "ECDSA", hash: "SHA-256" } as const) : ({ name: "Ed25519" } as const);
  const sig = new Uint8Array(await crypto.subtle.sign(sigAlg, privateKey, toArrayBuffer(input)));
  return `${h}.${p}.${b64uEncode(sig)}`;
}

function issueReq(headers: Record<string, string> = {}) {
  return new Request("https://kagitaba.kotoba.cloud/xrpc/cloud.kotoba.kms.issueAccessPolicy", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify({
      resourcePattern: "kagitaba://vault/awai-4809/**",
      recipients: ["did:example:alice"],
    }),
  });
}

const LEGACY_TOKEN = "synthetic-legacy-admin-token-value-9988";

describe("AWAI-4809 key-attested JWT assertion auth", () => {
  beforeEach(() => {
    resetReplayCacheForTests();
  });

  it("accepts valid ES256 assertion with publicKeyJwk and https audience", async () => {
    const spy = kvSpy();
    const kmsKey = await genEs256KeyPair();
    const bot = await genEs256KeyPair();
    const env = {
      POLICY_STORE: spy.kv,
      KMS_SIGNING_KEY_PEM: kmsKey.pem,
      KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
        { kid: "bot-es256-1", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyJwk: bot.publicJwk },
      ]),
    };
    const jwt = await signJwt("ES256", bot.pair.privateKey, { kid: "bot-es256-1" }, {});
    const res = await worker.fetch(issueReq({ authorization: `Bearer ${jwt}` }), env);
    expect(res.status).toBe(201);
    expect(res.headers.get("X-Kagitaba-Auth-Mode")).toBe("jwt-assertion");
    expect(res.headers.get("Deprecation")).toBeNull();
  });

  it("accepts valid ES256 assertion with publicKeyMultibase and did:web audience", async () => {
    const spy = kvSpy();
    const kmsKey = await genEs256KeyPair();
    const bot = await genEs256KeyPair();
    const env = {
      POLICY_STORE: spy.kv,
      KMS_SIGNING_KEY_PEM: kmsKey.pem,
      KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
        { kid: "bot-mb-1", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyMultibase: bot.multibase },
      ]),
    };
    const jwt = await signJwt(
      "ES256",
      bot.pair.privateKey,
      { kid: "bot-mb-1" },
      { aud: "did:web:kagitaba.kotoba.cloud" },
    );
    const res = await worker.fetch(issueReq({ authorization: `Bearer ${jwt}` }), env);
    expect(res.status).toBe(201);
    expect(res.headers.get("X-Kagitaba-Auth-Mode")).toBe("jwt-assertion");
  });

  it("accepts valid Ed25519 assertions (EdDSA + JWK, Ed25519 + multibase, raw base64url)", async () => {
    const kmsKey = await genEs256KeyPair();
    const ed = await genEd25519KeyPair();

    for (const [label, keyField, algHeader, aud] of [
      ["jwk", { publicKeyJwk: ed.publicJwk }, "EdDSA", "https://kagitaba.kotoba.cloud"],
      ["multibase", { publicKeyMultibase: ed.multibase }, "Ed25519", "did:web:kagitaba.kotoba.cloud"],
      ["raw", { publicKeyBase64Url: ed.rawB64u }, "EdDSA", "https://kagitaba.kotoba.cloud"],
    ] as const) {
      const spy = kvSpy();
      const env = {
        POLICY_STORE: spy.kv,
        KMS_SIGNING_KEY_PEM: kmsKey.pem,
        KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
          { kid: `ed-${label}`, issuer: "did:web:ed.awai.network", alg: "Ed25519", ...keyField },
        ]),
      };
      const jwt = await signJwt(
        algHeader,
        ed.pair.privateKey,
        { kid: `ed-${label}` },
        { iss: "did:web:ed.awai.network", aud },
      );
      const res = await worker.fetch(issueReq({ authorization: `Bearer ${jwt}` }), env);
      expect(res.status, label).toBe(201);
      expect(res.headers.get("X-Kagitaba-Auth-Mode")).toBe("jwt-assertion");
    }
  });

  it("rejects replayed jti for both ES256 and Ed25519 across cold isolates with exp+60s KV TTL", async () => {
    const spy = kvSpy();
    const es = await genEs256KeyPair();
    const ed = await genEd25519KeyPair();
    const nowS = Math.floor(Date.now() / 1000);
    const expS = nowS + 45;
    const env: AuthEnv = {
      POLICY_STORE: spy.kv,
      KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
        { kid: "es-1", issuer: "did:web:es.awai.network", alg: "ES256", publicKeyJwk: es.publicJwk },
        { kid: "ed-1", issuer: "did:web:ed.awai.network", alg: "Ed25519", publicKeyJwk: ed.publicJwk },
      ]),
    };

    const esJwt = await signJwt(
      "ES256",
      es.pair.privateKey,
      { kid: "es-1" },
      { iss: "did:web:es.awai.network", iat: nowS, exp: expS, jti: "replay-check-es256-0001" },
    );
    const edJwt = await signJwt(
      "EdDSA",
      ed.pair.privateKey,
      { kid: "ed-1" },
      { iss: "did:web:ed.awai.network", iat: nowS, exp: expS, jti: "replay-check-ed25519-001" },
    );

    const r1 = await authorizeMutation(issueReq({ authorization: `Bearer ${esJwt}` }), env, "issueAccessPolicy", { nowS });
    expect(r1.ok).toBe(true);
    const r2 = await authorizeMutation(issueReq({ authorization: `Bearer ${esJwt}` }), env, "issueAccessPolicy", { nowS });
    expect(r2).toEqual({ ok: false, status: 401, error: "replayed_jti" });

    // Simulate cold isolate: memory cache wiped, KV store persists replay entry
    resetReplayCacheForTests();
    const r3 = await authorizeMutation(issueReq({ authorization: `Bearer ${esJwt}` }), env, "issueAccessPolicy", { nowS });
    expect(r3).toEqual({ ok: false, status: 401, error: "replayed_jti" });

    const r4 = await authorizeMutation(issueReq({ authorization: `Bearer ${edJwt}` }), env, "issueAccessPolicy", { nowS });
    expect(r4.ok).toBe(true);
    resetReplayCacheForTests();
    const r5 = await authorizeMutation(issueReq({ authorization: `Bearer ${edJwt}` }), env, "issueAccessPolicy", { nowS });
    expect(r5).toEqual({ ok: false, status: 401, error: "replayed_jti" });

    const jtiPuts = spy.puts.filter((p) => p.key.startsWith(JTI_REPLAY_PREFIX));
    expect(jtiPuts).toHaveLength(2);
    for (const p of jtiPuts) {
      expect(p.options?.expirationTtl).toBe(expS - nowS + 60);
      expect(p.options?.expirationTtl).toBeGreaterThanOrEqual(60);
      expect(p.value).not.toContain(esJwt);
      expect(p.value).not.toContain(edJwt);
      expect(p.value).not.toContain("replay-check-");
    }
  });

  it("enforces TTL <= 120s, exp > iat, and exp > now", async () => {
    const spy = kvSpy();
    const es = await genEs256KeyPair();
    const nowS = Math.floor(Date.now() / 1000);
    const env: AuthEnv = {
      POLICY_STORE: spy.kv,
      KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
        { kid: "es-ttl", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyJwk: es.publicJwk },
      ]),
    };

    const ok120 = await signJwt("ES256", es.pair.privateKey, { kid: "es-ttl" }, { iat: nowS, exp: nowS + 120 });
    expect((await authorizeMutation(issueReq({ authorization: `Bearer ${ok120}` }), env, "issueAccessPolicy", { nowS })).ok).toBe(true);

    const ttl121 = await signJwt("ES256", es.pair.privateKey, { kid: "es-ttl" }, { iat: nowS, exp: nowS + 121 });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${ttl121}` }), env, "issueAccessPolicy", { nowS }))
      .toEqual({ ok: false, status: 401, error: "assertion_ttl_exceeded" });

    const expEqIat = await signJwt("ES256", es.pair.privateKey, { kid: "es-ttl" }, { iat: nowS, exp: nowS });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${expEqIat}` }), env, "issueAccessPolicy", { nowS }))
      .toEqual({ ok: false, status: 401, error: "invalid_assertion_lifetime" });

    const expired = await signJwt("ES256", es.pair.privateKey, { kid: "es-ttl" }, { iat: nowS - 50, exp: nowS });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${expired}` }), env, "issueAccessPolicy", { nowS }))
      .toEqual({ ok: false, status: 401, error: "assertion_expired" });
  });

  it("enforces |iat - now| <= 60s clock skew", async () => {
    const spy = kvSpy();
    const es = await genEs256KeyPair();
    const nowS = Math.floor(Date.now() / 1000);
    const env: AuthEnv = {
      POLICY_STORE: spy.kv,
      KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
        { kid: "es-skew", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyJwk: es.publicJwk },
      ]),
    };

    const plus60 = await signJwt("ES256", es.pair.privateKey, { kid: "es-skew" }, { iat: nowS + 60, exp: nowS + 120 });
    expect((await authorizeMutation(issueReq({ authorization: `Bearer ${plus60}` }), env, "issueAccessPolicy", { nowS })).ok).toBe(true);

    const minus60 = await signJwt("ES256", es.pair.privateKey, { kid: "es-skew" }, { iat: nowS - 60, exp: nowS + 30 });
    expect((await authorizeMutation(issueReq({ authorization: `Bearer ${minus60}` }), env, "issueAccessPolicy", { nowS })).ok).toBe(true);

    const plus61 = await signJwt("ES256", es.pair.privateKey, { kid: "es-skew" }, { iat: nowS + 61, exp: nowS + 120 });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${plus61}` }), env, "issueAccessPolicy", { nowS }))
      .toEqual({ ok: false, status: 401, error: "assertion_clock_skew" });

    const minus61 = await signJwt("ES256", es.pair.privateKey, { kid: "es-skew" }, { iat: nowS - 61, exp: nowS + 30 });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${minus61}` }), env, "issueAccessPolicy", { nowS }))
      .toEqual({ ok: false, status: 401, error: "assertion_clock_skew" });
  });

  it("rejects wrong, trailing-slash, HTTP, array, or missing aud claims", async () => {
    const spy = kvSpy();
    const es = await genEs256KeyPair();
    const env: AuthEnv = {
      POLICY_STORE: spy.kv,
      KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
        { kid: "es-aud", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyJwk: es.publicJwk },
      ]),
    };

    for (const badAud of [
      "https://evil.example",
      "https://kagitaba.kotoba.cloud/",
      "http://kagitaba.kotoba.cloud",
      "did:web:other.kotoba.cloud",
      ["https://kagitaba.kotoba.cloud"],
      undefined,
    ]) {
      const jwt = await signJwt("ES256", es.pair.privateKey, { kid: "es-aud" }, { aud: badAud });
      const res = await authorizeMutation(issueReq({ authorization: `Bearer ${jwt}` }), env, "issueAccessPolicy");
      expect(res, JSON.stringify(badAud)).toEqual({ ok: false, status: 401, error: "invalid_audience" });
    }
  });

  it("rejects unknown key, tampered sig, alg mismatch, suspended key, embedded jwk, lxm/method restrictions, sub!=iss, and ambiguous key", async () => {
    const spy = kvSpy();
    const es = await genEs256KeyPair();
    const esOther = await genEs256KeyPair();
    const ed = await genEd25519KeyPair();
    const env: AuthEnv = {
      POLICY_STORE: spy.kv,
      KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
        { kid: "es-1", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyJwk: es.publicJwk },
        { kid: "es-2", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyJwk: esOther.publicJwk },
        { kid: "susp", issuer: "did:web:susp.awai.network", alg: "ES256", publicKeyJwk: es.publicJwk, suspended: true },
        { kid: "limited", issuer: "did:web:lim.awai.network", alg: "ES256", publicKeyJwk: es.publicJwk, allowedMethods: ["revokeAccessPolicy"] },
      ]),
    };

    const unknownJwt = await signJwt("ES256", es.pair.privateKey, { kid: "missing" }, {});
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${unknownJwt}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 401, error: "unknown_key" });

    const validJwt = await signJwt("ES256", es.pair.privateKey, { kid: "es-1" }, {});
    const parts = validJwt.split(".");
    const tamperedSig = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -2)}${parts[2].endsWith("AA") ? "BB" : "AA"}`;
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${tamperedSig}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 401, error: "invalid_signature" });

    const algConfusion = await signJwt("EdDSA", ed.pair.privateKey, { kid: "es-1" }, {});
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${algConfusion}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 401, error: "algorithm_mismatch" });

    const suspendedJwt = await signJwt("ES256", es.pair.privateKey, { kid: "susp" }, { iss: "did:web:susp.awai.network" });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${suspendedJwt}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 403, error: "key_suspended" });

    const embeddedJwk = await signJwt("ES256", es.pair.privateKey, { kid: "es-1", jwk: es.publicJwk }, {});
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${embeddedJwk}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 401, error: "embedded_key_header_forbidden" });

    const badLxm = await signJwt("ES256", es.pair.privateKey, { kid: "es-1" }, { lxm: "cloud.kotoba.kms.revokeAccessPolicy" });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${badLxm}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 403, error: "method_not_allowed" });

    const restrictedMethod = await signJwt("ES256", es.pair.privateKey, { kid: "limited" }, { iss: "did:web:lim.awai.network" });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${restrictedMethod}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 403, error: "method_not_allowed" });

    const badSub = await signJwt("ES256", es.pair.privateKey, { kid: "es-1" }, { sub: "did:web:other.awai.network" });
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${badSub}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 401, error: "invalid_subject" });

    const noKid = await signJwt("ES256", es.pair.privateKey, {}, {});
    expect(await authorizeMutation(issueReq({ authorization: `Bearer ${noKid}` }), env, "issueAccessPolicy"))
      .toEqual({ ok: false, status: 401, error: "ambiguous_key" });

    // No jti should have been persisted for any failed assertion
    expect(spy.puts.filter((p) => p.key.startsWith(JTI_REPLAY_PREFIX))).toHaveLength(0);
  });

  it("supports optional AUTHN Service Binding and fails closed on every error", async () => {
    const spy = kvSpy();
    const kmsKey = await genEs256KeyPair();
    let calls = 0;

    const okBinding = {
      async fetch(req: Request) {
        calls++;
        expect(req.url).toBe("https://kotobase-authn.internal/rpc/verify-operator");
        const body = (await req.json()) as Record<string, unknown>;
        expect(body.action).toBe("kms:issueAccessPolicy");
        return new Response(JSON.stringify({
          ok: true,
          allowed: true,
          subject: "did:web:op.awai.network",
          audience: "https://kagitaba.kotoba.cloud",
          action: "kms:issueAccessPolicy",
        }), { status: 200, headers: { "content-type": "application/json" } });
      },
    } as unknown as Fetcher;

    // Disabled binding must never be invoked
    const disabledEnv = {
      POLICY_STORE: spy.kv,
      KMS_SIGNING_KEY_PEM: kmsKey.pem,
      AUTHN: okBinding,
      AUTHN_BINDING_ENABLED: "false",
      AUTHN_ALLOWED_SUBJECTS: "did:web:op.awai.network",
    };
    const rDisabled = await worker.fetch(issueReq({ authorization: "Biscuit bsc_test" }), disabledEnv);
    expect(rDisabled.status).toBe(503);
    expect(calls).toBe(0);

    // Enabled + allowlisted subject succeeds
    const enabledEnv = {
      ...disabledEnv,
      AUTHN_BINDING_ENABLED: "true",
      ALLOW_LEGACY_ADMIN_TOKEN: "true",
      ADMIN_TOKEN: LEGACY_TOKEN,
    };
    const rOk = await worker.fetch(issueReq({ authorization: "Bearer mro_operator_token" }), enabledEnv);
    expect(rOk.status).toBe(201);
    expect(rOk.headers.get("X-Kagitaba-Auth-Mode")).toBe("authn-service-binding");
    expect(calls).toBe(1);

    // Empty allowlist fails closed 503
    const rEmptyAllow = await worker.fetch(issueReq({ authorization: "Biscuit bsc_test" }), {
      ...enabledEnv,
      AUTHN_ALLOWED_SUBJECTS: "",
    });
    expect(rEmptyAllow.status).toBe(503);

    // Unlisted subject fails closed 403
    const rForbidden = await worker.fetch(issueReq({ authorization: "Biscuit bsc_test" }), {
      ...enabledEnv,
      AUTHN_ALLOWED_SUBJECTS: "did:web:other.awai.network",
    });
    expect(rForbidden.status).toBe(403);

    // AUTHN failure / wrong aud / wrong action / ok:false fails closed 401 with zero fallback to ADMIN_TOKEN
    for (const resp of [
      new Response("nope", { status: 401 }),
      new Response("boom", { status: 500 }),
      new Response(JSON.stringify({ ok: false, allowed: false }), { status: 200 }),
      new Response(JSON.stringify({ ok: true, allowed: true, subject: "did:web:op.awai.network", audience: "https://evil.example" }), { status: 200 }),
      new Response(JSON.stringify({ ok: true, allowed: true, subject: "did:web:op.awai.network", action: "kms:revokeAccessPolicy" }), { status: 200 }),
    ]) {
      const failBinding = { async fetch() { return resp; } } as unknown as Fetcher;
      const rFail = await worker.fetch(issueReq({ authorization: "Bearer mro_operator_token" }), {
        ...enabledEnv,
        AUTHN: failBinding,
      });
      expect(rFail.status).toBe(401);
    }
  });

  it("gates static ADMIN_TOKEN behind explicit ALLOW_LEGACY_ADMIN_TOKEN=true with zero silent fallback", async () => {
    const spy = kvSpy();
    const kmsKey = await genEs256KeyPair();
    const bot = await genEs256KeyPair();

    // Unset / false / "0" must fail closed even when ADMIN_TOKEN is set
    for (const flag of [undefined, "false", "0"]) {
      const res = await worker.fetch(issueReq({ authorization: `Bearer ${LEGACY_TOKEN}` }), {
        POLICY_STORE: spy.kv,
        KMS_SIGNING_KEY_PEM: kmsKey.pem,
        ADMIN_TOKEN: LEGACY_TOKEN,
        ALLOW_LEGACY_ADMIN_TOKEN: flag,
      });
      expect(res.status).toBe(503);
    }

    // When assertion keys are configured and flag is off, static token gets 401
    const rWithKeys = await worker.fetch(issueReq({ authorization: `Bearer ${LEGACY_TOKEN}` }), {
      POLICY_STORE: spy.kv,
      KMS_SIGNING_KEY_PEM: kmsKey.pem,
      ADMIN_TOKEN: LEGACY_TOKEN,
      KMS_TRUSTED_ASSERTION_KEYS: JSON.stringify([
        { kid: "b1", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyJwk: bot.publicJwk },
      ]),
    });
    expect(rWithKeys.status).toBe(401);

    // Explicit flag enables transitional static ADMIN_TOKEN with deprecation headers
    const legacyEnv = {
      POLICY_STORE: spy.kv,
      KMS_SIGNING_KEY_PEM: kmsKey.pem,
      ADMIN_TOKEN: LEGACY_TOKEN,
      ALLOW_LEGACY_ADMIN_TOKEN: "true",
    };
    const rLegacyOk = await worker.fetch(issueReq({ authorization: `Bearer ${LEGACY_TOKEN}` }), legacyEnv);
    expect(rLegacyOk.status).toBe(201);
    expect(rLegacyOk.headers.get("X-Kagitaba-Auth-Mode")).toBe("legacy-admin-token");
    expect(rLegacyOk.headers.get("Deprecation")).toBe("true");
    expect(rLegacyOk.headers.get("X-Kagitaba-Auth-Deprecated")).toContain("static-admin-token");

    // Wrong static token -> 401
    const rLegacyBad = await worker.fetch(issueReq({ authorization: "Bearer wrong-token" }), legacyEnv);
    expect(rLegacyBad.status).toBe(401);

    // Broken/replayed JWT assertion NEVER falls back to static ADMIN_TOKEN
    const badJwt = await signJwt("ES256", bot.pair.privateKey, { kid: "unknown" }, {});
    const rNoFallback = await worker.fetch(issueReq({ authorization: `Bearer ${badJwt}` }), legacyEnv);
    expect(rNoFallback.status).toBe(401);
  });

  it("prevents secret leakage in error bodies, health, DID doc, and KV (ADR-0093)", async () => {
    const spy = kvSpy();
    const kmsKey = await genEs256KeyPair();
    const bot = await genEs256KeyPair();

    // Private JWK `d` rejected fail-closed 503 without echoing private material
    const privConfig = JSON.stringify([
      { kid: "bad-priv", issuer: "did:web:bot.awai.network", alg: "ES256", publicKeyJwk: bot.privateJwk },
    ]);
    const envPriv = {
      POLICY_STORE: spy.kv,
      KMS_SIGNING_KEY_PEM: kmsKey.pem,
      ADMIN_TOKEN: LEGACY_TOKEN,
      ALLOW_LEGACY_ADMIN_TOKEN: "true",
      KMS_TRUSTED_ASSERTION_KEYS: privConfig,
    };
    const rPriv = await worker.fetch(issueReq({ authorization: `Bearer ${LEGACY_TOKEN}` }), envPriv);
    expect(rPriv.status).toBe(503);
    const privBody = await rPriv.text();
    expect(privBody).not.toContain(bot.privateJwk.d!);
    expect(privBody).not.toContain(LEGACY_TOKEN);
    expect(privBody).not.toContain(kmsKey.pem.slice(0, 30));

    // PEM private key rejected fail-closed 503 without echoing PEM
    const rPem = await worker.fetch(issueReq({}), {
      POLICY_STORE: spy.kv,
      KMS_SIGNING_KEY_PEM: kmsKey.pem,
      KMS_TRUSTED_ASSERTION_KEYS: bot.pem,
    });
    expect(rPem.status).toBe(503);
    expect(await rPem.text()).not.toContain("PRIVATE KEY");

    // Health and DID doc expose zero secret fields or private scalar `d`
    const healthTxt = await (await worker.fetch(new Request("https://kagitaba.kotoba.cloud/health"), envPriv)).text();
    expect(healthTxt).not.toContain(LEGACY_TOKEN);
    expect(healthTxt).not.toContain(bot.privateJwk.d!);
    expect(healthTxt).not.toContain("PRIVATE KEY");
    const healthJson = JSON.parse(healthTxt) as { auth: { trustedAssertionKeysValid: boolean } };
    expect(healthJson.auth.trustedAssertionKeysValid).toBe(false);

    const didTxt = await (await worker.fetch(new Request("https://kagitaba.kotoba.cloud/.well-known/did.json"), envPriv)).text();
    expect(didTxt).not.toContain(LEGACY_TOKEN);
    expect(didTxt).not.toContain('"d"');
    expect(didTxt).not.toContain("PRIVATE KEY");

    // Failed auth response never echoes raw bearer token
    const fakeBearer = "very-secret-failed-bearer-token-value-12345";
    const rFail = await worker.fetch(issueReq({ authorization: `Bearer ${fakeBearer}` }), {
      POLICY_STORE: spy.kv,
      KMS_SIGNING_KEY_PEM: kmsKey.pem,
      ADMIN_TOKEN: LEGACY_TOKEN,
      ALLOW_LEGACY_ADMIN_TOKEN: "true",
    });
    expect(rFail.status).toBe(401);
    const failBody = await rFail.text();
    expect(failBody).not.toContain(fakeBearer);
    expect(failBody).not.toContain(LEGACY_TOKEN);
  });
});
