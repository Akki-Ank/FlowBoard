/* Auth flow smoke test against the local API. */
const BASE = "http://localhost:4000/api/v1";
let failures = 0;

function check(name, condition, extra = "") {
  const mark = condition ? "PASS" : "FAIL";
  if (!condition) failures += 1;
  console.log(`${mark}  ${name}${extra ? ` — ${extra}` : ""}`);
}

function getCookie(res) {
  const setCookie = res.headers.get("set-cookie") ?? "";
  const match = setCookie.match(/fb_refresh=([^;]+)/);
  return match ? match[1] : null;
}

const email = `smoke+${Date.now()}@flowboard.test`;
const password = "SmokeTest!123";

// 1. register
let res = await fetch(`${BASE}/auth/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Smoke Tester", email, password }),
});
const reg = (await res.json()).data;
check("register returns 201 + accessToken", res.status === 201 && Boolean(reg?.accessToken));
const cookie1 = getCookie(res);
check("register sets refresh cookie", Boolean(cookie1));
check("register user shape", reg?.user?.email === email && reg?.user?.hasPassword === true && reg?.user?.emailVerified === false);

// 2. weak password rejected
res = await fetch(`${BASE}/auth/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "X", email: `x${Date.now()}@t.io`, password: "short" }),
});
check("weak password rejected with 400", res.status === 400);

// 3. duplicate email
res = await fetch(`${BASE}/auth/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Dup", email, password }),
});
check("duplicate email rejected with 409", res.status === 409);

// 4. login wrong password
res = await fetch(`${BASE}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password: "WrongPass!123" }),
});
check("wrong password rejected with 401", res.status === 401);

// 5. login ok
res = await fetch(`${BASE}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
const login = (await res.json()).data;
const cookie2 = getCookie(res);
check("login returns 200 + token + cookie", res.status === 200 && Boolean(login?.accessToken) && Boolean(cookie2));

// 6. refresh rotates
res = await fetch(`${BASE}/auth/refresh`, {
  method: "POST",
  headers: { Cookie: `fb_refresh=${cookie2}` },
});
const refreshed = (await res.json()).data;
const cookie3 = getCookie(res);
check("refresh returns new access token", res.status === 200 && Boolean(refreshed?.accessToken));
check("refresh rotates the cookie", Boolean(cookie3) && cookie3 !== cookie2);

// 7. reused old cookie is rejected AND nukes sessions
res = await fetch(`${BASE}/auth/refresh`, {
  method: "POST",
  headers: { Cookie: `fb_refresh=${cookie2}` },
});
check("reused refresh token rejected with 401", res.status === 401);
res = await fetch(`${BASE}/auth/refresh`, {
  method: "POST",
  headers: { Cookie: `fb_refresh=${cookie3}` },
});
check("theft detection revoked the whole chain", res.status === 401);

// 8. fresh login → sessions list
res = await fetch(`${BASE}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
const login2 = (await res.json()).data;
const cookie4 = getCookie(res);
res = await fetch(`${BASE}/auth/sessions`, {
  headers: { Authorization: `Bearer ${login2.accessToken}`, Cookie: `fb_refresh=${cookie4}` },
});
const sessions = (await res.json()).data;
check(
  "sessions lists current session",
  res.status === 200 && Array.isArray(sessions?.sessions) && sessions.sessions.some((s) => s.current),
  `count=${sessions?.sessions?.length}`,
);

// 9. bearer required
res = await fetch(`${BASE}/auth/sessions`);
check("sessions without bearer rejected 401", res.status === 401);

// 10. forgot password always 200
res = await fetch(`${BASE}/auth/forgot-password`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: "who@nowhere.test" }),
});
check("forgot-password never leaks existence", res.status === 200);

// 11. logout clears
res = await fetch(`${BASE}/auth/logout`, {
  method: "POST",
  headers: { Cookie: `fb_refresh=${cookie4}` },
});
check("logout 200", res.status === 200);
res = await fetch(`${BASE}/auth/refresh`, {
  method: "POST",
  headers: { Cookie: `fb_refresh=${cookie4}` },
});
check("refresh after logout rejected 401", res.status === 401);

console.log(failures === 0 ? "\nALL AUTH CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
