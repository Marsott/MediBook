import argon2 from "argon2";
import { z } from "zod";
import { pool } from "../db/pool.js";

const registrationSchema = z.object({
  amka: z
    .string({ error: "Συμπλήρωσε το ΑΜΚΑ." })
    .regex(/^[0-9]{11}$/, "Το ΑΜΚΑ πρέπει να έχει 11 ψηφία."),
  password: z
    .string({ error: "Συμπλήρωσε τον κωδικό." })
    .min(15, "Ο κωδικός πρέπει να έχει τουλάχιστον 15 χαρακτήρες.")
    .max(128, "Ο κωδικός πρέπει να έχει έως 128 χαρακτήρες."),
});

export async function registerPatient(request, response) {
  const parsed = registrationSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Έλεγξε τα στοιχεία σου.",
    });
  }

  const { amka, password } = parsed.data;

  try {
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const result = await pool.query(
      `INSERT INTO patients (amka, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (amka) DO NOTHING
       RETURNING id`,
      [amka, passwordHash],
    );

    if (result.rowCount === 0) {
      return response.status(409).json({
        error: "Υπάρχει ήδη λογαριασμός με αυτό το ΑΜΚΑ.",
      });
    }

    return response.status(201).json({
      message: "Ο λογαριασμός σου δημιουργήθηκε.",
    });
  } catch (error) {
    console.error("Patient registration failed:", error.code ?? error.name);

    return response.status(500).json({
      error: "Η εγγραφή δεν ολοκληρώθηκε. Δοκίμασε ξανά αργότερα.",
    });
  }
}