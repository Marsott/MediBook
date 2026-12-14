import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import { pool } from "../db/pool.js";
import {
  doctorSessionAudience,
  doctorSessionCookieName,
  patientSessionAudience,
  sessionCookieName,
  sessionCookieOptions,
} from "../config/sessionCookie.js";

const loginSchema = z.object({
  amka: z.string().regex(/^[0-9]{11}$/),
  password: z.string().min(1).max(128),
});

const fallbackHash = await argon2.hash("medibook-login-placeholder", {
  type: argon2.argon2id,
});

function createLoginHandler({ query, cookieName, audience }) {
  return async function login(request, response) {
    response.set("Cache-Control", "no-store");
    const parsed = loginSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({
        error: "Συμπλήρωσε ΑΜΚΑ 11 ψηφίων και κωδικό.",
      });
    }

    const { amka, password } = parsed.data;

    try {
      const { rows: [account] } = await pool.query(query, [amka]);
      const matches = await argon2.verify(
        account?.password_hash ?? fallbackHash,
        password,
      );

      if (!account?.password_hash || !matches) {
        return response.status(401).json({ error: "Λάθος ΑΜΚΑ ή κωδικός." });
      }

      const token = jwt.sign({}, env.JWT_SECRET, {
        algorithm: "HS256",
        audience,
        subject: String(account.id),
        expiresIn: env.JWT_EXPIRES_IN,
      });

      const previousRoleCookie =
        cookieName === sessionCookieName ? doctorSessionCookieName : sessionCookieName;

      response.clearCookie(previousRoleCookie, sessionCookieOptions);
      response.cookie(cookieName, token, sessionCookieOptions);
      return response.json({ message: "Συνδέθηκες επιτυχώς." });
    } catch (error) {
      console.error(`Login failed (${audience}):`, error.code ?? error.name);
      return response.status(500).json({
        error: "Η σύνδεση δεν ολοκληρώθηκε. Δοκίμασε ξανά αργότερα.",
      });
    }
  };
}

export const loginPatient = createLoginHandler({
  query: "SELECT id, password_hash FROM patients WHERE amka = $1",
  cookieName: sessionCookieName,
  audience: patientSessionAudience,
});

export const loginDoctor = createLoginHandler({
  query: "SELECT id, password_hash FROM doctors WHERE amka = $1",
  cookieName: doctorSessionCookieName,
  audience: doctorSessionAudience,
});
