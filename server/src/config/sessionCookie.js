import { env } from "./env.js";

export const sessionCookieName = "medibook_session";

export const sessionCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api",
};