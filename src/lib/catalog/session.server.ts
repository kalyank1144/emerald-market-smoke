import { createHmac, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, getRequestHeader, setCookie } from "@tanstack/react-start/server";
import { dbQuery } from "@/lib/db";

const COOKIE = "emerald_counter";
const FOURTEEN_DAYS = 60 * 60 * 24 * 14;

function secret() {
  const configured = process.env.COUNTER_SECRET?.trim();
  if (configured) return configured;
  // The fallback is in the public source, so anyone could sign a session with it.
  if (process.env.NODE_ENV === "production") throw new Error("COUNTER_SECRET is not set.");
  return "emerald-counter-session";
}

function sign(exp: number, version: number) {
  const body = `v2.${version}.${exp}`;
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

/** The session version a genuine, unexpired token was signed for, or null. */
function tokenVersion(token: string | undefined) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const version = Number(parts[1]);
  const exp = Number(parts[2]);
  if (!Number.isInteger(version) || !Number.isFinite(exp) || exp < Date.now()) return null;
  const expected = sign(exp, version);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return version;
}

export async function counterEmail() {
  const rows = await dbQuery<{ email: string }>("select email from counter_account where id = 1");
  return rows[0]?.email ?? null;
}

async function sessionVersion() {
  const rows = await dbQuery<{ session_version: number }>(
    "select session_version from counter_account where id = 1",
  );
  return rows[0]?.session_version ?? null;
}

export async function readCounterSession() {
  const version = tokenVersion(getCookie(COOKIE));
  return version !== null && version === (await sessionVersion());
}

const MAX_ATTEMPTS = 8;

function visitorKey() {
  // Vercel sets x-real-ip itself, so a visitor cannot choose it there.
  const address = getRequestHeader("x-real-ip") ?? "local";
  return createHmac("sha256", secret()).update(`visitor:${address}`).digest("hex");
}

/** Count this sign-in try before checking the password, so parallel tries all count. */
export async function takeSignInAttempt() {
  await dbQuery("delete from counter_attempt where window_start < now() - interval '15 minutes'");
  const rows = await dbQuery<{ attempts: number }>(
    `insert into counter_attempt (visitor, attempts) values ($1, 1)
     on conflict (visitor) do update set attempts = counter_attempt.attempts + 1
     returning attempts`,
    [visitorKey()],
  );
  if ((rows[0]?.attempts ?? 1) > MAX_ATTEMPTS) {
    throw new Error("Too many tries. Wait 15 minutes and try again.");
  }
}

export async function clearSignInAttempts() {
  await dbQuery("delete from counter_attempt where visitor = $1", [visitorKey()]);
}

export async function writeCounterSession() {
  const version = await sessionVersion();
  if (version === null) throw new Error("The counter login is not set up.");
  const exp = Date.now() + FOURTEEN_DAYS * 1000;
  setCookie(COOKIE, sign(exp, version), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: FOURTEEN_DAYS,
  });
}

export function clearCounterSession() {
  deleteCookie(COOKIE, { path: "/" });
}
