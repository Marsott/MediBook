import { env } from "./env.js";

export const sessionCookieName = "medibook_session";

export const sessionCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api",
};

export const doctorSessionCookieName = "medibook_doctor_session";
export const patientSessionAudience = "medibook:patient";
export const doctorSessionAudience = "medibook:doctor";