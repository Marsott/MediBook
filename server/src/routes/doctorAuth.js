import argon2 from "argon2";
import { z } from "zod";
import { pool } from "../db/pool.js";
import {
  doctorSessionCookieName,
  sessionCookieOptions,
} from "../config/sessionCookie.js";

const databaseId = z.string().refine(
  (value) => /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n,
  "Επίλεξε έγκυρη ειδικότητα και περιοχή.",
);

const registrationSchema = z.object({
  amka: z.string().regex(/^[0-9]{11}$/, "Το ΑΜΚΑ πρέπει να έχει 11 ψηφία."),
  password: z.string().min(15, "Ο κωδικός χρειάζεται τουλάχιστον 15 χαρακτήρες.").max(128),
  fullName: z.string().trim().min(1, "Συμπλήρωσε το ονοματεπώνυμο.").max(150),
  specialtyId: databaseId,
  areaId: databaseId,
  phone: z.string().trim().min(1, "Συμπλήρωσε το τηλέφωνο του ιατρείου.").max(30),
  email: z.string().trim().max(254).pipe(z.email("Συμπλήρωσε έγκυρο επαγγελματικό email.")),
  practiceAddress: z.string().trim().min(1, "Συμπλήρωσε τη διεύθυνση του ιατρείου.").max(255),
});

export async function registerDoctor(request, response) {
  const parsed = registrationSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Έλεγξε τα στοιχεία σου.",
    });
  }

  const {
    amka, password, fullName, specialtyId, areaId, phone, email, practiceAddress,
  } = parsed.data;

  try {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

    const result = await pool.query(
      `INSERT INTO doctors (
         amka, password_hash, full_name, specialty_id, area_id, phone, email, practice_address
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (amka) DO NOTHING`,
      [amka, passwordHash, fullName, specialtyId, areaId, phone, email, practiceAddress],
    );

    if (result.rowCount === 0) {
      return response.status(409).json({
        error: "Υπάρχει ήδη καταχώριση με αυτό το ΑΜΚΑ.",
      });
    }

    return response.status(201).json({
      message: "Ο λογαριασμός ιατρού δημιουργήθηκε.",
    });
  } catch (error) {
    if (error.code === "23503") {
      return response.status(400).json({
        error: "Επίλεξε έγκυρη ειδικότητα και περιοχή.",
      });
    }

    console.error("Doctor registration failed:", error.code ?? error.name);
    return response.status(500).json({ error: "Η εγγραφή δεν ολοκληρώθηκε." });
  }
}

export function logoutDoctor(request, response) {
  if (!request.is("application/json")) return response.status(415).end();

  response.set("Cache-Control", "no-store");
  response.clearCookie(doctorSessionCookieName, sessionCookieOptions);
  return response.status(204).end();
}