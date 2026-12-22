import { createHmac, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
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

function sign(exp: number) {
  const body = `v1.${exp}`;
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function validToken(token: string | undefined) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = sign(exp);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function counterEmail() {
  const rows = await dbQuery<{ email: string }>("select email from counter_account where id = 1");
  return rows[0]?.email ?? null;
}

export function readCounterSession() {
  return validToken(getCookie(COOKIE));
}

export function writeCounterSession() {
  const exp = Date.now() + FOURTEEN_DAYS * 1000;
  setCookie(COOKIE, sign(exp), {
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
