import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import { pool } from "../db/pool.js";

const loginSchema = z.object({
  amka: z.string().regex(/^[0-9]{11}$/),
  password: z.string().min(1).max(128),
});

const fallbackHash = await argon2.hash("medibook-login-placeholder", {
  type: argon2.argon2id,
});

export async function loginPatient(request, response) {
  response.set("Cache-Control", "no-store");

  const parsed = loginSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      error: "Συμπλήρωσε ΑΜΚΑ 11 ψηφίων και κωδικό.",
    });
  }

  const { amka, password } = parsed.data;

  try {
    const { rows } = await pool.query(
      "SELECT id, password_hash FROM patients WHERE amka = $1",
      [amka],
    );

    const patient = rows[0];
    const passwordMatches = await argon2.verify(
      patient?.password_hash ?? fallbackHash,
      password,
    );

    if (!patient || !passwordMatches) {
      return response.status(401).json({
        error: "Λάθος ΑΜΚΑ ή κωδικός.",
      });
    }

    const token = jwt.sign({}, env.JWT_SECRET, {
      algorithm: "HS256",
      subject: String(patient.id),
      expiresIn: env.JWT_EXPIRES_IN,
    });

    response.cookie("medibook_session", token, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api",
    });

    return response.status(200).json({
      message: "Συνδέθηκες επιτυχώς.",
    });
  } catch (error) {
    console.error("Patient login failed:", error.code ?? error.name);

    return response.status(500).json({
      error: "Η σύνδεση δεν ολοκληρώθηκε. Δοκίμασε ξανά αργότερα.",
    });
  }
}