// Key-attested JWT assertion auth (ES256 / Ed25519 <=120s + single-use jti replay store),
// optional same-account AUTHN Service Binding verification, and explicit transitional
// ADMIN_TOKEN deprecation gate for kagitaba-kms (codex:AWAI-4809, DesignDecision
// awai-4809.zero-human-machine-auth).
//
// Zero external runtime dependencies: pure WebCrypto + BigInt.
// ADR-0093: never accept private keys in config, never log or echo tokens/keys/secrets.
// Fail-closed: invalid/replayed/expired/unrecognized credentials never fall back silently.

const NSID_PREFIX = "cloud.kotoba.kms.";
const KMS_ORIGIN = "https://kagitaba.kotoba.cloud";
const KMS_DID = "did:web:kagitaba.kotoba.cloud";

export const KMS_AUDIENCES: ReadonlySet<string> = new Set([KMS_ORIGIN, KMS_DID]);
export const MAX_ASSERTION_TTL_SECONDS = 120;
export const MAX_CLOCK_SKEW_SECONDS = 60;
export const JTI_REPLAY_PREFIX = "kms-auth-jti:";

const JTI_RE = /^[A-Za-z0-9_.:-]{16,128}$/;
const COMPACT_JWT_RE = /^([A-Za-z0-9_-]{10,512})\.([A-Za-z0-9_-]{10,2048})\.([A-Za-z0-9_-]{80,120})$/;
const DID_RE = /^did:[a-z0-9]+:[A-Za-z0-9._:%-]+$/;
const B64URL_RE = /^[A-Za-z0-9_-]+$/;
const VERIFY_PATH_RE = /^\/[A-Za-z0-9/_-]+$/;
const PRIVATE_PEM_RE = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/i;
const FORBIDDEN_JWK_FIELDS = new Set(["d", "p", "q", "dp", "dq", "qi", "oth", "k"]);
const B58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

const P256_P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;
const P256_B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;
const P256_SQRT_EXP = (P256_P + 1n) >> 2n;
const P256_PUB_PREFIX = [0x80, 0x24] as const;
const ED25519_PUB_PREFIX = [0xed, 0x01] as const;

const MAX_MEMORY_REPLAY_ENTRIES = 4096;
const memoryReplayCache = new Map<string, number>();

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export type AssertionAlg = "ES256" | "Ed25519";

export interface AuthEnv {
  POLICY_STORE: KVNamespace;
  JTI_REPLAY_STORE?: KVNamespace;
  KMS_TRUSTED_ASSERTION_KEYS?: string;
  AUTHN?: Fetcher;
  AUTHN_BINDING_ENABLED?: string;
  AUTHN_VERIFY_PATH?: string;
  AUTHN_ALLOWED_SUBJECTS?: string;
  ALLOW_LEGACY_ADMIN_TOKEN?: string;
  ADMIN_TOKEN?: string;
}

export interface TrustedAssertionKeyEntry {
  kid: string;
  issuer: string;
  alg: AssertionAlg;
  publicKeyJwk?: JsonWebKey;
  publicKeyMultibase?: string;
  publicKeyBase64Url?: string;
  allowedMethods?: string[];
  suspended?: boolean;
}

export interface AuthSuccess {
  ok: true;
  mode: "jwt-assertion" | "authn-service-binding" | "legacy-admin-token";
  subject: string;
  kid?: string;
  deprecated?: boolean;
}

export interface AuthFailure {
  ok: false;
  status: 401 | 403 | 503;
  error: string;
}

export type AuthResult = AuthSuccess | AuthFailure;

export interface AuthStatusSummary {
  assertionEnabled: true;
  assertionAlgorithms: ["ES256", "Ed25519"];
  trustedAssertionKeyCount: number;
  trustedAssertionKeysValid: boolean;
  authnBindingEnabled: boolean;
  legacyAdminTokenEnabled: boolean;
}

type ParsedKeysResult =
  | { ok: true; entries: TrustedAssertionKeyEntry[] }
  | { ok: false; error: string };

export function resetReplayCacheForTests(): void {
  memoryReplayCache.clear();
}

export function getAuthStatusSummary(env: AuthEnv): AuthStatusSummary {
  const parsed = parseTrustedAssertionKeys(env.KMS_TRUSTED_ASSERTION_KEYS);
  return {
    assertionEnabled: true,
    assertionAlgorithms: ["ES256", "Ed25519"],
    trustedAssertionKeyCount: parsed.ok ? parsed.entries.length : 0,
    trustedAssertionKeysValid: parsed.ok,
    authnBindingEnabled: env.AUTHN_BINDING_ENABLED === "true" && Boolean(env.AUTHN),
    legacyAdminTokenEnabled:
      env.ALLOW_LEGACY_ADMIN_TOKEN === "true" &&
      typeof env.ADMIN_TOKEN === "string" &&
      env.ADMIN_TOKEN.length > 0,
  };
}

export function applyAuthHeaders(res: Response, auth: AuthSuccess): Response {
  const headers = new Headers(res.headers);
  headers.set("X-Kagitaba-Auth-Mode", auth.mode);
  if (auth.deprecated === true) {
    headers.set("Deprecation", "true");
    headers.set(
      "X-Kagitaba-Auth-Deprecated",
      "static-admin-token; migrate to key-attested ES256/Ed25519 JWT assertion (AWAI-4809)",
    );
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function decodeBase64Url(input: string): Uint8Array | null {
  if (typeof input !== "string" || input.length === 0 || !B64URL_RE.test(input)) return null;
  const rem = input.length % 4;
  if (rem === 1) return null;
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + (rem === 0 ? "" : "=".repeat(4 - rem));
  try {
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function decodeBase58Btc(input: string): Uint8Array | null {
  if (typeof input !== "string" || input.length === 0) return null;
  let value = 0n;
  for (let i = 0; i < input.length; i++) {
    const idx = B58_ALPHABET.indexOf(input[i]);
    if (idx < 0) return null;
    value = value * 58n + BigInt(idx);
  }
  const bytes: number[] = [];
  while (value > 0n) {
    bytes.push(Number(value & 0xffn));
    value >>= 8n;
  }
  bytes.reverse();
  for (let i = 0; i < input.length && input[i] === "1"; i++) bytes.unshift(0);
  return Uint8Array.from(bytes);
}

function parseJsonObjectFromBase64Url(input: string): Record<string, unknown> | null {
  const bytes = decodeBase64Url(input);
  if (!bytes) return null;
  try {
    const parsed: unknown = JSON.parse(textDecoder.decode(bytes));
    return isPlainObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let n = 0n;
  for (let i = 0; i < bytes.length; i++) n = (n << 8n) | BigInt(bytes[i]);
  return n;
}

function bigIntToBytes32(n: bigint): Uint8Array {
  const out = new Uint8Array(32);
  let cur = n;
  for (let i = 31; i >= 0; i--) {
    out[i] = Number(cur & 0xffn);
    cur >>= 8n;
  }
  return out;
}

function mod(a: bigint, m: bigint): bigint {
  const r = a % m;
  return r >= 0n ? r : r + m;
}

function modPow(base: bigint, exp: bigint, m: bigint): bigint {
  let result = 1n;
  let b = mod(base, m);
  let e = exp;
  while (e > 0n) {
    if ((e & 1n) === 1n) result = (result * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return result;
}

function isOnP256Curve(x: bigint, y: bigint): boolean {
  if (x < 0n || x >= P256_P || y < 0n || y >= P256_P) return false;
  const lhs = (y * y) % P256_P;
  const rhs = mod(x * x * x - 3n * x + P256_B, P256_P);
  return lhs === rhs;
}

function decompressP256Point(compressed: Uint8Array): Uint8Array | null {
  if (compressed.length !== 33) return null;
  const prefix = compressed[0];
  if (prefix !== 0x02 && prefix !== 0x03) return null;
  const xBytes = compressed.subarray(1, 33);
  const x = bytesToBigInt(xBytes);
  if (x >= P256_P) return null;
  const rhs = mod(x * x * x - 3n * x + P256_B, P256_P);
  let y = modPow(rhs, P256_SQRT_EXP, P256_P);
  if ((y * y) % P256_P !== rhs) return null;
  const wantOdd = prefix === 0x03;
  if ((y & 1n) === 1n !== wantOdd) y = P256_P - y;
  if (!isOnP256Curve(x, y)) return null;
  const uncompressed = new Uint8Array(65);
  uncompressed[0] = 0x04;
  uncompressed.set(xBytes, 1);
  uncompressed.set(bigIntToBytes32(y), 33);
  return uncompressed;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function containsPrivateKeyMaterial(value: unknown, depth = 0): boolean {
  if (depth > 8) return true;
  if (typeof value === "string") return PRIVATE_PEM_RE.test(value);
  if (Array.isArray(value)) return value.some((item) => containsPrivateKeyMaterial(item, depth + 1));
  if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_JWK_FIELDS.has(k)) return true;
      if (containsPrivateKeyMaterial(v, depth + 1)) return true;
    }
  }
  return false;
}

function sanitizePublicJwk(jwk: JsonWebKey, alg: AssertionAlg): JsonWebKey | null {
  if (alg === "ES256") {
    if (jwk.kty !== "EC" || jwk.crv !== "P-256") return null;
    if (typeof jwk.x !== "string" || typeof jwk.y !== "string") return null;
    const x = decodeBase64Url(jwk.x);
    const y = decodeBase64Url(jwk.y);
    if (!x || x.length !== 32 || !y || y.length !== 32) return null;
    if (!isOnP256Curve(bytesToBigInt(x), bytesToBigInt(y))) return null;
    return { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y };
  }
  if (jwk.kty !== "OKP" || jwk.crv !== "Ed25519") return null;
  if (typeof jwk.x !== "string") return null;
  const x = decodeBase64Url(jwk.x);
  if (!x || x.length !== 32) return null;
  return { kty: "OKP", crv: "Ed25519", x: jwk.x };
}

function decodeMultibaseKey(mb: string, alg: AssertionAlg): Uint8Array | null {
  const s = mb.startsWith("did:key:") ? mb.slice(8) : mb;
  if (!s.startsWith("z") || s.length > 128) return null;
  const decoded = decodeBase58Btc(s.slice(1));
  if (!decoded) return null;
  if (alg === "ES256") {
    if (decoded.length !== 35 || decoded[0] !== P256_PUB_PREFIX[0] || decoded[1] !== P256_PUB_PREFIX[1]) {
      return null;
    }
    return decompressP256Point(decoded.subarray(2));
  }
  if (decoded.length !== 34 || decoded[0] !== ED25519_PUB_PREFIX[0] || decoded[1] !== ED25519_PUB_PREFIX[1]) {
    return null;
  }
  return decoded.subarray(2);
}

function decodeRawKey(b64u: string, alg: AssertionAlg): Uint8Array | null {
  const raw = decodeBase64Url(b64u);
  if (!raw) return null;
  if (alg === "ES256") {
    if (raw.length === 65 && raw[0] === 0x04) {
      const x = bytesToBigInt(raw.subarray(1, 33));
      const y = bytesToBigInt(raw.subarray(33, 65));
      return isOnP256Curve(x, y) ? raw : null;
    }
    if (raw.length === 33) return decompressP256Point(raw);
    return null;
  }
  return raw.length === 32 ? raw : null;
}

export function parseTrustedAssertionKeys(rawConfig: string | undefined): ParsedKeysResult {
  if (rawConfig === undefined || rawConfig.trim() === "") {
    return { ok: true, entries: [] };
  }
  if (PRIVATE_PEM_RE.test(rawConfig)) {
    return { ok: false, error: "misconfigured_trusted_keys" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawConfig);
  } catch {
    return { ok: false, error: "misconfigured_trusted_keys" };
  }
  if (!Array.isArray(parsed)) {
    return { ok: false, error: "misconfigured_trusted_keys" };
  }
  if (containsPrivateKeyMaterial(parsed)) {
    return { ok: false, error: "misconfigured_trusted_keys" };
  }

  const entries: TrustedAssertionKeyEntry[] = [];
  const seen = new Set<string>();

  for (const item of parsed) {
    if (!isPlainObject(item)) return { ok: false, error: "misconfigured_trusted_keys" };
    const { kid, issuer, alg, publicKeyJwk, publicKeyMultibase, publicKeyBase64Url, allowedMethods, suspended } = item;
    if (typeof kid !== "string" || kid.trim() === "" || kid.length > 128) {
      return { ok: false, error: "misconfigured_trusted_keys" };
    }
    if (typeof issuer !== "string" || issuer.trim() === "" || issuer.length > 256) {
      return { ok: false, error: "misconfigured_trusted_keys" };
    }
    if (alg !== "ES256" && alg !== "Ed25519") {
      return { ok: false, error: "misconfigured_trusted_keys" };
    }
    const pairKey = `${issuer}\0${kid}`;
    if (seen.has(pairKey)) return { ok: false, error: "misconfigured_trusted_keys" };
    seen.add(pairKey);

    const representations =
      (publicKeyJwk !== undefined ? 1 : 0) +
      (publicKeyMultibase !== undefined ? 1 : 0) +
      (publicKeyBase64Url !== undefined ? 1 : 0);
    if (representations !== 1) return { ok: false, error: "misconfigured_trusted_keys" };

    const entry: TrustedAssertionKeyEntry = { kid, issuer, alg };
    if (publicKeyJwk !== undefined) {
      if (!isPlainObject(publicKeyJwk)) return { ok: false, error: "misconfigured_trusted_keys" };
      const sanitized = sanitizePublicJwk(publicKeyJwk as unknown as JsonWebKey, alg);
      if (!sanitized) return { ok: false, error: "misconfigured_trusted_keys" };
      entry.publicKeyJwk = sanitized;
    } else if (publicKeyMultibase !== undefined) {
      if (typeof publicKeyMultibase !== "string" || !decodeMultibaseKey(publicKeyMultibase, alg)) {
        return { ok: false, error: "misconfigured_trusted_keys" };
      }
      entry.publicKeyMultibase = publicKeyMultibase;
    } else {
      if (typeof publicKeyBase64Url !== "string" || !decodeRawKey(publicKeyBase64Url, alg)) {
        return { ok: false, error: "misconfigured_trusted_keys" };
      }
      entry.publicKeyBase64Url = publicKeyBase64Url;
    }

    if (allowedMethods !== undefined) {
      if (
        !Array.isArray(allowedMethods) ||
        allowedMethods.some((m) => typeof m !== "string" || m.trim() === "" || m.length > 128)
      ) {
        return { ok: false, error: "misconfigured_trusted_keys" };
      }
      entry.allowedMethods = [...allowedMethods];
    }
    if (suspended !== undefined) {
      if (typeof suspended !== "boolean") return { ok: false, error: "misconfigured_trusted_keys" };
      entry.suspended = suspended;
    }
    entries.push(entry);
  }

  return { ok: true, entries };
}

async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const bytes = typeof input === "string" ? textEncoder.encode(input) : input;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", toArrayBuffer(bytes)));
  let hex = "";
  for (let i = 0; i < digest.length; i++) hex += digest[i].toString(16).padStart(2, "0");
  return hex;
}

async function importTrustedPublicKey(
  entry: TrustedAssertionKeyEntry,
): Promise<{ cryptoKey: CryptoKey; fingerprintHex: string } | null> {
  const algorithm =
    entry.alg === "ES256"
      ? ({ name: "ECDSA", namedCurve: "P-256" } as const)
      : ({ name: "Ed25519" } as const);
  try {
    let cryptoKey: CryptoKey;
    if (entry.publicKeyJwk) {
      const sanitized = sanitizePublicJwk(entry.publicKeyJwk, entry.alg);
      if (!sanitized) return null;
      cryptoKey = await crypto.subtle.importKey("jwk", sanitized, algorithm, true, ["verify"]);
    } else if (entry.publicKeyMultibase) {
      const raw = decodeMultibaseKey(entry.publicKeyMultibase, entry.alg);
      if (!raw) return null;
      cryptoKey = await crypto.subtle.importKey("raw", toArrayBuffer(raw), algorithm, true, ["verify"]);
    } else if (entry.publicKeyBase64Url) {
      const raw = decodeRawKey(entry.publicKeyBase64Url, entry.alg);
      if (!raw) return null;
      cryptoKey = await crypto.subtle.importKey("raw", toArrayBuffer(raw), algorithm, true, ["verify"]);
    } else {
      return null;
    }
    const exportedRaw = new Uint8Array((await crypto.subtle.exportKey("raw", cryptoKey)) as ArrayBuffer);
    const fingerprintHex = await sha256Hex(exportedRaw);
    return { cryptoKey, fingerprintHex };
  } catch {
    return null;
  }
}

function pruneMemoryReplayCache(nowS: number): void {
  for (const [k, expAt] of memoryReplayCache) {
    if (expAt <= nowS) memoryReplayCache.delete(k);
  }
  while (memoryReplayCache.size >= MAX_MEMORY_REPLAY_ENTRIES) {
    const oldest = memoryReplayCache.keys().next().value;
    if (oldest === undefined) break;
    memoryReplayCache.delete(oldest);
  }
}

async function checkAndConsumeJti(
  env: AuthEnv,
  jtiKey: string,
  exp: number,
  nowS: number,
): Promise<boolean> {
  pruneMemoryReplayCache(nowS);
  const memExp = memoryReplayCache.get(jtiKey);
  if (memExp !== undefined && memExp > nowS) return false;

  const replayStore = env.JTI_REPLAY_STORE ?? env.POLICY_STORE;
  const existing = await replayStore.get<{ expiresAt?: number }>(jtiKey, "json");
  if (existing && (typeof existing.expiresAt !== "number" || existing.expiresAt > nowS)) {
    memoryReplayCache.set(jtiKey, typeof existing.expiresAt === "number" ? existing.expiresAt : exp + MAX_CLOCK_SKEW_SECONDS);
    return false;
  }

  const expiresAt = exp + MAX_CLOCK_SKEW_SECONDS;
  const expirationTtl = Math.max(60, exp - nowS + MAX_CLOCK_SKEW_SECONDS);
  memoryReplayCache.set(jtiKey, expiresAt);
  await replayStore.put(
    jtiKey,
    JSON.stringify({ exp, expiresAt, recordedAt: nowS }),
    { expirationTtl },
  );
  return true;
}

async function timingSafeEqualDigest(a: string, b: string): Promise<boolean> {
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", toArrayBuffer(textEncoder.encode(a))),
    crypto.subtle.digest("SHA-256", toArrayBuffer(textEncoder.encode(b))),
  ]);
  const ua = new Uint8Array(da);
  const ub = new Uint8Array(db);
  if (ua.length !== ub.length) return false;
  let diff = 0;
  for (let i = 0; i < ua.length; i++) diff |= ua[i] ^ ub[i];
  return diff === 0;
}

export async function verifyJwtAssertion(
  token: string,
  env: AuthEnv,
  entries: TrustedAssertionKeyEntry[],
  method: string,
  nowS: number = Math.floor(Date.now() / 1000),
): Promise<AuthResult> {
  const nsid = `${NSID_PREFIX}${method}`;
  const m = COMPACT_JWT_RE.exec(token);
  if (!m) return { ok: false, status: 401, error: "malformed_assertion" };

  const headerB64 = m[1];
  const payloadB64 = m[2];
  const sigB64 = m[3];

  const header = parseJsonObjectFromBase64Url(headerB64);
  const payload = parseJsonObjectFromBase64Url(payloadB64);
  if (!header || !payload) return { ok: false, status: 401, error: "malformed_assertion" };

  if ("jwk" in header || "jku" in header || "x5c" in header || "x5u" in header) {
    return { ok: false, status: 401, error: "embedded_key_header_forbidden" };
  }
  if (header.typ !== "JWT") return { ok: false, status: 401, error: "invalid_assertion_header" };
  if (header.alg !== "ES256" && header.alg !== "EdDSA" && header.alg !== "Ed25519") {
    return { ok: false, status: 401, error: "unsupported_algorithm" };
  }
  if (header.kid !== undefined && (typeof header.kid !== "string" || header.kid.trim() === "" || header.kid.length > 128)) {
    return { ok: false, status: 401, error: "invalid_kid" };
  }

  const iss = payload.iss;
  if (typeof iss !== "string" || iss.trim() === "" || iss.length > 256) {
    return { ok: false, status: 401, error: "invalid_issuer" };
  }
  if (payload.sub !== undefined && (typeof payload.sub !== "string" || payload.sub !== iss)) {
    return { ok: false, status: 401, error: "invalid_subject" };
  }
  if (typeof payload.aud !== "string" || !KMS_AUDIENCES.has(payload.aud)) {
    return { ok: false, status: 401, error: "invalid_audience" };
  }

  const iat = payload.iat;
  const exp = payload.exp;
  if (typeof iat !== "number" || !Number.isSafeInteger(iat) || typeof exp !== "number" || !Number.isSafeInteger(exp)) {
    return { ok: false, status: 401, error: "invalid_assertion_lifetime" };
  }
  if (exp <= iat) return { ok: false, status: 401, error: "invalid_assertion_lifetime" };
  if (exp - iat > MAX_ASSERTION_TTL_SECONDS) return { ok: false, status: 401, error: "assertion_ttl_exceeded" };
  if (Math.abs(iat - nowS) > MAX_CLOCK_SKEW_SECONDS) return { ok: false, status: 401, error: "assertion_clock_skew" };
  if (exp <= nowS) return { ok: false, status: 401, error: "assertion_expired" };

  if (payload.nbf !== undefined) {
    if (typeof payload.nbf !== "number" || !Number.isSafeInteger(payload.nbf)) {
      return { ok: false, status: 401, error: "invalid_assertion_lifetime" };
    }
    if (payload.nbf > nowS + MAX_CLOCK_SKEW_SECONDS) {
      return { ok: false, status: 401, error: "assertion_not_yet_valid" };
    }
  }

  const jti = payload.jti;
  if (typeof jti !== "string" || !JTI_RE.test(jti)) {
    return { ok: false, status: 401, error: "invalid_jti" };
  }

  if (payload.lxm !== undefined && (typeof payload.lxm !== "string" || payload.lxm !== nsid)) {
    return { ok: false, status: 403, error: "method_not_allowed" };
  }

  const issuerMatches = entries.filter((entry) => entry.issuer === iss);
  let matched: TrustedAssertionKeyEntry | undefined;
  if (typeof header.kid === "string") {
    matched = issuerMatches.find((entry) => entry.kid === header.kid);
  } else if (issuerMatches.length === 1) {
    matched = issuerMatches[0];
  } else if (issuerMatches.length > 1) {
    return { ok: false, status: 401, error: "ambiguous_key" };
  }
  if (!matched) return { ok: false, status: 401, error: "unknown_key" };
  if (matched.suspended === true) return { ok: false, status: 403, error: "key_suspended" };

  if (matched.alg === "ES256" && header.alg !== "ES256") {
    return { ok: false, status: 401, error: "algorithm_mismatch" };
  }
  if (matched.alg === "Ed25519" && header.alg !== "EdDSA" && header.alg !== "Ed25519") {
    return { ok: false, status: 401, error: "algorithm_mismatch" };
  }

  if (matched.allowedMethods && matched.allowedMethods.length > 0) {
    if (!matched.allowedMethods.includes(nsid) && !matched.allowedMethods.includes(method)) {
      return { ok: false, status: 403, error: "method_not_allowed" };
    }
  }

  const sigBytes = decodeBase64Url(sigB64);
  if (!sigBytes || sigBytes.byteLength !== 64) {
    return { ok: false, status: 401, error: "invalid_signature" };
  }

  const imported = await importTrustedPublicKey(matched);
  if (!imported) return { ok: false, status: 503, error: "misconfigured_trusted_keys" };

  const signingInput = textEncoder.encode(`${headerB64}.${payloadB64}`);
  const verifyAlg =
    matched.alg === "ES256"
      ? ({ name: "ECDSA", hash: "SHA-256" } as const)
      : ({ name: "Ed25519" } as const);

  let verified = false;
  try {
    verified = await crypto.subtle.verify(
      verifyAlg,
      imported.cryptoKey,
      toArrayBuffer(sigBytes),
      toArrayBuffer(signingInput),
    );
  } catch {
    verified = false;
  }
  if (!verified) return { ok: false, status: 401, error: "invalid_signature" };

  const jtiKey = JTI_REPLAY_PREFIX + (await sha256Hex(`${matched.issuer}\0${matched.kid}\0${imported.fingerprintHex}\0${jti}`));
  const consumed = await checkAndConsumeJti(env, jtiKey, exp, nowS);
  if (!consumed) return { ok: false, status: 401, error: "replayed_jti" };

  return {
    ok: true,
    mode: "jwt-assertion",
    subject: matched.issuer,
    kid: matched.kid,
  };
}

function parseAllowedSubjects(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  const out = new Set<string>();
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (trimmed && DID_RE.test(trimmed)) out.add(trimmed);
  }
  return out;
}

export async function verifyAuthnServiceBinding(
  authHeader: string,
  env: AuthEnv,
  method: string,
): Promise<AuthResult> {
  if (env.AUTHN_BINDING_ENABLED !== "true" || !env.AUTHN) {
    return { ok: false, status: 401, error: "authn_binding_disabled" };
  }
  const allowedSubjects = parseAllowedSubjects(env.AUTHN_ALLOWED_SUBJECTS);
  if (allowedSubjects.size === 0) {
    return { ok: false, status: 503, error: "authn_binding_misconfigured" };
  }
  const verifyPath = (env.AUTHN_VERIFY_PATH ?? "").trim() || "/rpc/verify-operator";
  if (!VERIFY_PATH_RE.test(verifyPath) || verifyPath.includes("..")) {
    return { ok: false, status: 503, error: "authn_binding_misconfigured" };
  }

  const nsid = `${NSID_PREFIX}${method}`;
  const action = `kms:${method}`;
  let data: unknown;
  try {
    const req = new Request(`https://kotobase-authn.internal${verifyPath}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: authHeader,
      },
      body: JSON.stringify({
        audience: KMS_ORIGIN,
        serviceDid: KMS_DID,
        method: nsid,
        action,
      }),
    });
    const resp = await env.AUTHN.fetch(req);
    if (resp.status !== 200) return { ok: false, status: 401, error: "authn_verification_failed" };
    data = await resp.json();
  } catch {
    return { ok: false, status: 401, error: "authn_verification_failed" };
  }

  if (!isPlainObject(data) || data.ok !== true || data.allowed !== true) {
    return { ok: false, status: 401, error: "authn_verification_failed" };
  }
  const subject = data.subject ?? data.did ?? data.principalDid ?? data.holderDid;
  if (typeof subject !== "string" || !DID_RE.test(subject)) {
    return { ok: false, status: 401, error: "authn_verification_failed" };
  }
  if (data.audience !== undefined && (typeof data.audience !== "string" || !KMS_AUDIENCES.has(data.audience))) {
    return { ok: false, status: 401, error: "authn_verification_failed" };
  }
  if (data.aud !== undefined && (typeof data.aud !== "string" || !KMS_AUDIENCES.has(data.aud))) {
    return { ok: false, status: 401, error: "authn_verification_failed" };
  }
  if (data.action !== undefined && data.action !== action) {
    return { ok: false, status: 401, error: "authn_verification_failed" };
  }
  if (!allowedSubjects.has(subject)) {
    return { ok: false, status: 403, error: "authn_subject_not_allowed" };
  }
  return {
    ok: true,
    mode: "authn-service-binding",
    subject,
  };
}

export async function authorizeMutation(
  req: Request,
  env: AuthEnv,
  method: string,
  opts?: { nowS?: number },
): Promise<AuthResult> {
  const parsedKeys = parseTrustedAssertionKeys(env.KMS_TRUSTED_ASSERTION_KEYS);
  if (!parsedKeys.ok) {
    return { ok: false, status: 503, error: parsedKeys.error };
  }

  const hasAssertionKeys = parsedKeys.entries.length > 0;
  const authnEnabled = env.AUTHN_BINDING_ENABLED === "true" && Boolean(env.AUTHN);
  const legacyEnabled = env.ALLOW_LEGACY_ADMIN_TOKEN === "true";
  const hasLegacySecret = legacyEnabled && typeof env.ADMIN_TOKEN === "string" && env.ADMIN_TOKEN.length > 0;

  if (!hasAssertionKeys && !authnEnabled && !hasLegacySecret) {
    return { ok: false, status: 503, error: "misconfigured: no mutation authenticator configured" };
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const providerHint = (req.headers.get("x-kms-auth-provider") ?? "").trim().toLowerCase();
  const legacyHeader = req.headers.get("x-kagitaba-admin") ?? "";

  if (providerHint === "authn" || authHeader.startsWith("Biscuit ")) {
    if (!authnEnabled) return { ok: false, status: 401, error: "authn_binding_disabled" };
    return verifyAuthnServiceBinding(authHeader, env, method);
  }

  if (authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7);
    if (COMPACT_JWT_RE.test(bearer) || providerHint === "assertion" || bearer.split(".").length === 3) {
      return verifyJwtAssertion(bearer, env, parsedKeys.entries, method, opts?.nowS);
    }
    if (authnEnabled && bearer.startsWith("mro_")) {
      return verifyAuthnServiceBinding(authHeader, env, method);
    }
    if (hasLegacySecret) {
      const ok = await timingSafeEqualDigest(bearer, env.ADMIN_TOKEN!);
      if (ok) {
        return { ok: true, mode: "legacy-admin-token", subject: "legacy:admin-token", deprecated: true };
      }
      return { ok: false, status: 401, error: "unauthorized" };
    }
    if (authnEnabled) {
      return verifyAuthnServiceBinding(authHeader, env, method);
    }
    return { ok: false, status: 401, error: "unauthorized" };
  }

  if (legacyHeader) {
    if (!hasLegacySecret) return { ok: false, status: 401, error: "unauthorized" };
    const ok = await timingSafeEqualDigest(legacyHeader, env.ADMIN_TOKEN!);
    if (ok) {
      return { ok: true, mode: "legacy-admin-token", subject: "legacy:admin-token", deprecated: true };
    }
    return { ok: false, status: 401, error: "unauthorized" };
  }

  return { ok: false, status: 401, error: "unauthorized" };
}
