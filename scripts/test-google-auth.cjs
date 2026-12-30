const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const ts = require("typescript");

const ROOT = path.resolve(__dirname, "..");

function loadTsModule(relPath, mocks = {}) {
  const absPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(absPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });

  const mod = { exports: {} };
  const customRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(mocks, specifier)) return mocks[specifier];
    if (specifier.startsWith("@/")) {
      const target = specifier.slice(2);
      const candidates = [`${target}.ts`, `${target}.tsx`, path.join(target, "index.ts")];
      for (const c of candidates) {
        if (fs.existsSync(path.join(ROOT, c))) return loadTsModule(c, mocks);
      }
    }
    if (specifier.startsWith(".")) {
      const base = path.resolve(path.dirname(absPath), specifier);
      for (const ext of [".ts", ".tsx", ".js", ""]) {
        const candidate = base + ext;
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return loadTsModule(path.relative(ROOT, candidate), mocks);
        }
      }
    }
    return Module.createRequire(absPath)(specifier);
  };

  const fn = new Function("exports", "require", "module", "__filename", "__dirname", outputText);
  fn(mod.exports, customRequire, mod, absPath, path.dirname(absPath));
  return mod.exports;
}

function makeJwt(header, payload, privateKey, alg) {
  const headerB64 = Buffer.from(JSON.stringify(header)).toString("base64url");
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const data = Buffer.from(`${headerB64}.${payloadB64}`);
  let sig;
  if (alg === "EdDSA") sig = crypto.sign(null, data, privateKey);
  else if (alg === "ES256") sig = crypto.sign("sha256", data, { key: privateKey, dsaEncoding: "ieee-p1363" });
  else if (alg === "RS256") sig = crypto.sign("sha256", data, privateKey);
  else throw new Error(`Unsupported test alg: ${alg}`);
  return `${headerB64}.${payloadB64}.${sig.toString("base64url")}`;
}

async function run() {
  const prevEnv = { ...process.env };
  process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";
  process.env.NEON_AUTH_BASE_URL = "https://ep-test.neonauth.c-9.eu-central-1.aws.neon.tech/neondb/auth/";
  process.env.NEON_AUTH_JWKS_URL = "https://ep-test.neonauth.c-9.eu-central-1.aws.neon.tech/neondb/auth/.well-known/jwks.json";
  process.env.NEXT_PUBLIC_SITE_URL = "https://almohandes-rust.vercel.app/";
  process.env.NODE_ENV = "production";

  const originalFetch = global.fetch;

  try {
    const oauthBridge = loadTsModule("lib/neon/oauth-bridge.ts");
    const neonAuth = loadTsModule("lib/neon/auth.ts", {
      "./db": { query: async () => [] },
    });

    // 1. Cookie preservation & fallback Set-Cookie parsing
    const multiHeaders = new Headers();
    multiHeaders.append(
      "Set-Cookie",
      "__Secure-neon-auth.session_challenge=abc.sig%3D; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=None; Partitioned",
    );
    multiHeaders.append(
      "Set-Cookie",
      "__Secure-neon-auth.session_challange=abc.sig%3D; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=None; Partitioned",
    );
    multiHeaders.append(
      "Set-Cookie",
      "__Secure-neon-auth.state=st123%3D; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=None",
    );
    multiHeaders.append(
      "Set-Cookie",
      "almohandes_session=should_not_copy; Max-Age=3600; Path=/; HttpOnly; Secure",
    );

    const extracted = oauthBridge.extractAuthFlowSetCookies(multiHeaders);
    assert.equal(extracted.setCookies.length, 3);
    assert.deepEqual(extracted.cookieNames, [
      "__Secure-neon-auth.session_challenge",
      "__Secure-neon-auth.session_challange",
      "__Secure-neon-auth.state",
    ]);
    for (const c of extracted.setCookies) {
      assert.match(c, /%3D;/, "must preserve raw %3D without double-encoding");
      assert.doesNotMatch(c, /%253D/, "must not double-encode %3D into %253D");
      assert.match(c, /HttpOnly; Secure; SameSite=Lax/);
      assert.match(c, /Path=\//);
      assert.match(c, /Max-Age=600/);
    }

    // Fallback splitter when getSetCookie is absent
    const combinedHeader =
      "__Secure-neon-auth.session_challenge=a%3D; Expires=Wed, 30 Dec 2026 10:31:00 GMT; Max-Age=600; Path=/, __Secure-neon-auth.session_challange=b%3D; Expires=Wed, 30 Dec 2026 10:31:00 GMT; Max-Age=600; Path=/";
    const split = oauthBridge.splitSetCookieHeader(combinedHeader);
    assert.equal(split.length, 2);
    assert.match(split[0], /^__Secure-neon-auth\.session_challenge=a%3D;/);
    assert.match(split[1], /^__Secure-neon-auth\.session_challange=b%3D;/);

    const incomingCookie =
      "almohandes_session=old; __Secure-neon-auth.session_challenge=abc.sig%3D; __Secure-neon-auth.session_challange=abc.sig%3D; __Secure-neon-auth.state=st123%3D; __Secure-neon-auth.session_token=ignore";
    const flowHeader = oauthBridge.extractAuthFlowCookieHeader(incomingCookie);
    assert.equal(
      flowHeader.header,
      "__Secure-neon-auth.session_challenge=abc.sig%3D; __Secure-neon-auth.session_challange=abc.sig%3D; __Secure-neon-auth.state=st123%3D",
    );
    const cleared = oauthBridge.clearAuthFlowCookieHeaders(incomingCookie);
    assert.equal(cleared.length, 3);
    for (const c of cleared) assert.match(c, /Max-Age=0/);

    // 2. JWT verification: EdDSA (Ed25519), ES256, RS256, plus negative cases
    const edPair = crypto.generateKeyPairSync("ed25519");
    const edJwk = { ...edPair.publicKey.export({ format: "jwk" }), alg: "EdDSA", kid: "ed-1" };
    const ecPair = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
    const ecJwk = { ...ecPair.publicKey.export({ format: "jwk" }), alg: "ES256", kid: "ec-1" };
    const rsaPair = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const rsaJwk = { ...rsaPair.publicKey.export({ format: "jwk" }), alg: "RS256", kid: "rs-1" };
    const jwksOverride = { keys: [edJwk, ecJwk, rsaJwk] };
    const now = Math.floor(Date.now() / 1000);
    const issuerBaseUrl = "https://ep-test.neonauth.c-9.eu-central-1.aws.neon.tech/neondb/auth";
    const issuerOrigin = "https://ep-test.neonauth.c-9.eu-central-1.aws.neon.tech";

    const edJwt = makeJwt(
      { alg: "EdDSA", typ: "JWT", kid: "ed-1" },
      { sub: "neon-user-1", email: "NewUser@Gmail.com", name: "Ahmed", iss: issuerOrigin, exp: now + 900 },
      edPair.privateKey,
      "EdDSA",
    );
    const edRes = await oauthBridge.verifyNeonJwtToken(edJwt, { jwksOverride, issuerBaseUrl });
    assert.equal(edRes.ok, true);
    assert.equal(edRes.identity.email, "newuser@gmail.com");
    assert.equal(edRes.identity.sub, "neon-user-1");
    assert.equal(edRes.identity.name, "Ahmed");

    const ecJwt = makeJwt(
      { alg: "ES256", typ: "JWT", kid: "ec-1" },
      { sub: "neon-user-2", email: "ec@example.com", iss: issuerBaseUrl, exp: now + 900 },
      ecPair.privateKey,
      "ES256",
    );
    assert.equal((await oauthBridge.verifyNeonJwtToken(ecJwt, { jwksOverride, issuerBaseUrl })).ok, true);

    const rsaJwt = makeJwt(
      { alg: "RS256", typ: "JWT", kid: "rs-1" },
      { sub: "neon-user-3", email: "rsa@example.com", iss: issuerOrigin, exp: now + 900 },
      rsaPair.privateKey,
      "RS256",
    );
    assert.equal((await oauthBridge.verifyNeonJwtToken(rsaJwt, { jwksOverride, issuerBaseUrl })).ok, true);

    // Negative JWT cases
    const expiredJwt = makeJwt(
      { alg: "EdDSA", kid: "ed-1" },
      { sub: "u", email: "a@b.com", iss: issuerOrigin, exp: now - 300 },
      edPair.privateKey,
      "EdDSA",
    );
    assert.deepEqual(
      await oauthBridge.verifyNeonJwtToken(expiredJwt, { jwksOverride, issuerBaseUrl }),
      { ok: false, errorCode: "jwt_expired" },
    );

    const wrongIssJwt = makeJwt(
      { alg: "EdDSA", kid: "ed-1" },
      { sub: "u", email: "a@b.com", iss: "https://evil.example.com", exp: now + 900 },
      edPair.privateKey,
      "EdDSA",
    );
    assert.deepEqual(
      await oauthBridge.verifyNeonJwtToken(wrongIssJwt, { jwksOverride, issuerBaseUrl }),
      { ok: false, errorCode: "jwt_invalid_issuer" },
    );

    const missingSubJwt = makeJwt(
      { alg: "EdDSA", kid: "ed-1" },
      { email: "a@b.com", iss: issuerOrigin, exp: now + 900 },
      edPair.privateKey,
      "EdDSA",
    );
    assert.deepEqual(
      await oauthBridge.verifyNeonJwtToken(missingSubJwt, { jwksOverride, issuerBaseUrl }),
      { ok: false, errorCode: "jwt_missing_sub" },
    );

    const tamperedJwt = edJwt.slice(0, -2) + (edJwt.endsWith("AA") ? "BB" : "AA");
    assert.deepEqual(
      await oauthBridge.verifyNeonJwtToken(tamperedJwt, { jwksOverride, issuerBaseUrl }),
      { ok: false, errorCode: "jwt_invalid_signature" },
    );

    // 3. /api/auth/google route preserves all challenge cookies without double-encoding
    global.fetch = async (url, init) => {
      assert.equal(
        url,
        "https://ep-test.neonauth.c-9.eu-central-1.aws.neon.tech/neondb/auth/sign-in/social",
      );
      const body = JSON.parse(init.body);
      assert.equal(body.callbackURL, "https://almohandes-rust.vercel.app/auth/neon-done?next=%2Fdashboard");
      const h = new Headers({ "Content-Type": "application/json" });
      h.append(
        "Set-Cookie",
        "__Secure-neon-auth.session_challenge=ch1.val%3D; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=None; Partitioned",
      );
      h.append(
        "Set-Cookie",
        "__Secure-neon-auth.session_challange=ch1.val%3D; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=None; Partitioned",
      );
      return new Response(JSON.stringify({ url: "https://accounts.google.com/o/oauth2/auth" }), {
        status: 200,
        headers: h,
      });
    };
    const googleRoute = loadTsModule("app/api/auth/google/route.ts");
    const googleReq = {
      json: async () => ({ next: "/dashboard" }),
      nextUrl: new URL("https://almohandes-rust.vercel.app/api/auth/google"),
    };
    const googleRes = await googleRoute.POST(googleReq);
    assert.equal(googleRes.status, 200);
    assert.equal(googleRes.headers.get("cache-control"), "no-store");
    const googleSetCookies = googleRes.headers.getSetCookie();
    assert.equal(googleSetCookies.length, 2);
    assert.match(googleSetCookies[0], /^__Secure-neon-auth\.session_challenge=ch1\.val%3D;/);
    assert.match(googleSetCookies[1], /^__Secure-neon-auth\.session_challange=ch1\.val%3D;/);

    // 4. /api/auth/bridge route tests
    const users = new Map([
      [
        "existing@example.com",
        {
          id: "00000000-0000-0000-0000-000000000001",
          email: "existing@example.com",
          phone: null,
          password_hash: neonAuth.hashPassword("AdminPass123!"),
          role: "admin",
        },
      ],
      [
        "member@example.com",
        {
          id: "00000000-0000-0000-0000-000000000002",
          email: "member@example.com",
          phone: null,
          password_hash: neonAuth.hashPassword("MemberPass123!"),
          role: "user",
        },
      ],
    ]);
    const profileUpdates = [];

    const mockAuthModule = {
      ...neonAuth,
      findUserByEmail: async (email) => users.get(email.trim().toLowerCase()) ?? null,
      loadUser: async (uid) => {
        for (const u of users.values()) {
          if (u.id === uid) return { id: u.id, email: u.email, phone: u.phone, role: u.role.trim().toLowerCase() };
        }
        return null;
      },
      createUser: async ({ email, fullName }) => {
        const normalized = email.trim().toLowerCase();
        const u = {
          id: "00000000-0000-0000-0000-000000000099",
          email: normalized,
          phone: null,
          password_hash: null,
          role: "user",
          fullName,
        };
        users.set(u.email, u);
        return { id: u.id, email: u.email, phone: null, role: u.role };
      },
    };
    const bridgeRoute = loadTsModule("app/api/auth/bridge/route.ts", {
      "@/lib/neon/auth": mockAuthModule,
      "@/lib/neon/db": {
        query: async (sql, params) => {
          profileUpdates.push({ sql, params });
          return [];
        },
      },
    });

    // 4a. Missing challenge cookie -> 401 without calling Neon Auth
    let neonCalled = false;
    global.fetch = async () => {
      neonCalled = true;
      throw new Error("should not call fetch");
    };
    const missingCookieRes = await bridgeRoute.POST(
      new Request("https://almohandes-rust.vercel.app/api/auth/bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verifier: "v-1" }),
      }),
    );
    assert.equal(missingCookieRes.status, 401);
    assert.equal(neonCalled, false);
    assert.equal((await missingCookieRes.json()).errorCode, "missing_challenge_cookie");

    // 4b. Invalid verifier -> 401 with safe errorCode
    global.fetch = async () =>
      new Response(JSON.stringify({ code: "INVALID_VERIFIER", error: "bad" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    const badVerifierRes = await bridgeRoute.POST(
      new Request("https://almohandes-rust.vercel.app/api/auth/bridge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: "__Secure-neon-auth.session_challenge=ch1.val%3D",
        },
        body: JSON.stringify({ verifier: "bad-verifier" }),
      }),
    );
    assert.equal(badVerifierRes.status, 401);
    assert.equal((await badVerifierRes.json()).errorCode, "invalid_verifier");

    // 4c. Valid verifier + EdDSA JWT via /token for a NEW user
    let seenGetSessionCookie = "";
    global.fetch = async (url, init) => {
      if (url.includes("/get-session?")) {
        seenGetSessionCookie = init.headers.Cookie;
        const h = new Headers({ "Content-Type": "application/json" });
        h.append("Set-Cookie", "__Secure-neon-auth.session_token=tok1%3D; HttpOnly; Secure; Path=/");
        return new Response(
          JSON.stringify({ session: { id: "s1" }, user: { email: "brandnew@gmail.com", name: "New User" } }),
          { status: 200, headers: h },
        );
      }
      if (url.endsWith("/token")) {
        assert.equal(init.headers.Cookie, "__Secure-neon-auth.session_token=tok1%3D");
        return new Response(
          JSON.stringify({
            token: makeJwt(
              { alg: "EdDSA", typ: "JWT", kid: "ed-1" },
              { sub: "neon-new-1", email: "brandnew@gmail.com", name: "New User", iss: issuerOrigin, exp: now + 900 },
              edPair.privateKey,
              "EdDSA",
            ),
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.endsWith("/.well-known/jwks.json")) {
        return new Response(JSON.stringify({ keys: [edJwk] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    };

    const newUserRes = await bridgeRoute.POST(
      new Request("https://almohandes-rust.vercel.app/api/auth/bridge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie:
            "__Secure-neon-auth.session_challenge=ch1.val%3D; __Secure-neon-auth.session_challange=ch1.val%3D",
        },
        body: JSON.stringify({ verifier: "good-verifier-new" }),
      }),
    );
    assert.equal(newUserRes.status, 200);
    assert.equal(newUserRes.headers.get("cache-control"), "no-store");
    assert.equal(
      seenGetSessionCookie,
      "__Secure-neon-auth.session_challenge=ch1.val%3D; __Secure-neon-auth.session_challange=ch1.val%3D",
    );
    const newUserBody = await newUserRes.json();
    assert.deepEqual(newUserBody, { success: true, role: "user" });
    const bridgeCookies = newUserRes.headers.getSetCookie();
    const sessionCookieHeader = bridgeCookies.find((c) => c.startsWith("almohandes_session="));
    assert.ok(sessionCookieHeader, "must set almohandes_session cookie");
    assert.match(sessionCookieHeader, /HttpOnly/i);
    assert.match(sessionCookieHeader, /Secure/i);
    assert.match(sessionCookieHeader, /SameSite=lax/i);
    assert.match(sessionCookieHeader, /Path=\//i);
    assert.match(sessionCookieHeader, /Max-Age=2592000/i);
    const clearedCookies = bridgeCookies.filter((c) => /Max-Age=0/i.test(c));
    assert.equal(clearedCookies.length, 2, "must clear both challenge cookies after success");
    const bridgeToken = sessionCookieHeader.split(";")[0].split("=")[1];
    assert.deepEqual(neonAuth.parseSessionToken(bridgeToken), {
      uid: "00000000-0000-0000-0000-000000000099",
      role: "user",
    });

    // 4d. Existing user with same email (admin) + set-auth-jwt header directly on /get-session
    global.fetch = async (url) => {
      if (url.includes("/get-session?")) {
        const jwt = makeJwt(
          { alg: "EdDSA", typ: "JWT", kid: "ed-1" },
          { sub: "neon-admin-1", email: "EXISTING@example.com", name: "Owner", iss: issuerBaseUrl, exp: now + 900 },
          edPair.privateKey,
          "EdDSA",
        );
        return new Response(
          JSON.stringify({ session: { id: "s2" }, user: { email: "existing@example.com", name: "Owner" } }),
          { status: 200, headers: { "Content-Type": "application/json", "set-auth-jwt": jwt } },
        );
      }
      if (url.endsWith("/.well-known/jwks.json")) {
        return new Response(JSON.stringify({ keys: [edJwk] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    };
    const existingRes = await bridgeRoute.POST(
      new Request("https://almohandes-rust.vercel.app/api/auth/bridge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: "__Secure-neon-auth.session_challenge=ch2.val%3D",
        },
        body: JSON.stringify({ verifier: "good-verifier-existing" }),
      }),
    );
    assert.equal(existingRes.status, 200);
    assert.deepEqual(await existingRes.json(), { success: true, role: "admin" });
    assert.equal(profileUpdates.length, 1);
    const existingToken = existingRes.headers
      .getSetCookie()
      .find((c) => c.startsWith("almohandes_session="))
      .split(";")[0]
      .split("=")[1];
    assert.deepEqual(neonAuth.parseSessionToken(existingToken), {
      uid: "00000000-0000-0000-0000-000000000001",
      role: "admin",
    });

    // 4e. Middleware WebCrypto check accepts bridge-issued session cookie AND does not bounce stale role="user" on /admin
    const middlewareMod = loadTsModule("lib/supabase/middleware.ts");
    const mkNextReq = (pathname, cookieVal) => ({
      nextUrl: Object.assign(new URL(`https://almohandes-rust.vercel.app${pathname}`), {
        clone() {
          return new URL(this.href);
        },
      }),
      cookies: { get: (name) => (name === "almohandes_session" ? { value: cookieVal } : undefined) },
    });
    const dashRes = await middlewareMod.updateSession(mkNextReq("/dashboard", bridgeToken));
    assert.equal(dashRes.status, 200, "middleware must accept bridge session cookie on /dashboard");
    const adminRes = await middlewareMod.updateSession(mkNextReq("/admin", existingToken));
    assert.equal(adminRes.status, 200, "middleware must accept existing admin bridge cookie on /admin");
    const promotedStaleRes = await middlewareMod.updateSession(mkNextReq("/admin", bridgeToken));
    assert.equal(
      promotedStaleRes.status,
      200,
      "middleware must NOT bounce a logged-in user on /admin based on stale cookie role; Node server enforces live DB role",
    );
    const unauthAdminRes = await middlewareMod.updateSession(mkNextReq("/admin", undefined));
    assert.equal(unauthAdminRes.status, 307, "middleware must redirect unauthenticated /admin to /login");
    assert.equal(
      unauthAdminRes.headers.get("location"),
      "https://almohandes-rust.vercel.app/login?next=%2Fadmin",
    );

    // 5. Email/password login continues working for BOTH member and admin with identical cookie attributes
    const issuedCookies = [];
    const shimMod = loadTsModule("lib/neon/shim.ts", {
      "./auth": mockAuthModule,
      "./db": { query: async () => [] },
    });
    const emailRoute = loadTsModule("app/api/auth/email/route.ts", {
      "@/lib/supabase/server": {
        createClient: async () =>
          shimMod.createShimClient({
            user: null,
            admin: false,
            setCookie: (name, value, options) => issuedCookies.push({ name, value, options }),
          }),
      },
      "@/lib/security": {
        cleanText: (v) => String(v ?? "").trim(),
        consumeRateLimit: async () => true,
        hasTrustedOrigin: () => true,
        readJsonObject: async (req) => req.json(),
        requestFingerprint: async (v) => v,
      },
      "@/lib/observability": { reportServerError: async () => {} },
    });

    for (const cred of [
      { email: "member@example.com", pass: "MemberPass123!", role: "user", uid: "00000000-0000-0000-0000-000000000002" },
      { email: "existing@example.com", pass: "AdminPass123!", role: "admin", uid: "00000000-0000-0000-0000-000000000001" },
    ]) {
      const res = await emailRoute.POST(
        new Request("https://almohandes-rust.vercel.app/api/auth/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "login", email: cred.email, password: cred.pass }),
        }),
      );
      assert.equal(res.status, 200);
      assert.equal((await res.json()).success, true);
      const last = issuedCookies[issuedCookies.length - 1];
      assert.equal(last.name, "almohandes_session");
      assert.deepEqual(last.options, neonAuth.sessionCookieOptions());
      assert.deepEqual(neonAuth.parseSessionToken(last.value), { uid: cred.uid, role: cred.role });
    }

    // 6. /auth/neon-done double-invocation guard test (Strict Mode simulation)
    const neonDoneSource = fs.readFileSync(path.join(ROOT, "app/auth/neon-done/page.tsx"), "utf8");
    assert.match(neonDoneSource, /useRef\(false\)/);
    assert.match(neonDoneSource, /credentials:\s*"include"/);
    assert.match(neonDoneSource, /cache:\s*"no-store"/);
    assert.match(neonDoneSource, /window\.location\.replace\(next\)/);

    // Execute the effect callback twice with persistent ref (React Strict Mode behavior)
    let bridgeCallCount = 0;
    let replacedTo = null;
    const refs = [];
    let effectFn = null;
    const fakeReact = {
      useState: (init) => [init, () => {}],
      useRef: (init) => {
        const ref = { current: init };
        refs.push(ref);
        return ref;
      },
      useEffect: (fn) => {
        effectFn = fn;
      },
    };
    const prevWindow = global.window;
    global.window = {
      location: {
        search: "?next=%2Fdashboard&neon_auth_session_verifier=once-only",
        replace: (target) => {
          replacedTo = target;
        },
      },
    };
    global.fetch = async (url, init) => {
      bridgeCallCount++;
      assert.equal(url, "/api/auth/bridge");
      assert.equal(init.credentials, "include");
      assert.equal(init.cache, "no-store");
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    };
    try {
      const neonDoneMod = loadTsModule("app/auth/neon-done/page.tsx", {
        react: fakeReact,
        "react/jsx-runtime": { jsx: () => null, jsxs: () => null },
      });
      neonDoneMod.default();
      assert.ok(effectFn, "useEffect callback registered");
      effectFn();
      effectFn(); // Strict Mode second invocation
      await new Promise((r) => setTimeout(r, 20));
      assert.equal(bridgeCallCount, 1, "bridge must be invoked exactly once under Strict Mode");
      assert.equal(replacedTo, "/dashboard");
    } finally {
      global.window = prevWindow;
    }

    console.log("Google auth & email/password regression checks passed (cookies, EdDSA/ES256/RS256 JWT, bridge new+existing+401, middleware, Strict Mode guard).");
  } finally {
    global.fetch = originalFetch;
    for (const k of Object.keys(process.env)) {
      if (!(k in prevEnv)) delete process.env[k];
    }
    Object.assign(process.env, prevEnv);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
