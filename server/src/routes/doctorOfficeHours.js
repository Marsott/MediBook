import { z } from "zod";
import { pool } from "../db/pool.js";

const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);

const officeHoursSchema = z.object({
  appointmentMinutes: z.number().int().min(1).max(1440),
  hours: z.array(z.object({
    weekday: z.number().int().min(1).max(7),
    opensAt: time,
    closesAt: time,
  })),
}).superRefine(({ hours }, context) => {
  const sorted = [...hours].sort(
    (a, b) => a.weekday - b.weekday || a.opensAt.localeCompare(b.opensAt),
  );

  let previous;

  for (const period of sorted) {
    if (period.opensAt >= period.closesAt) {
      context.addIssue({ code: "custom", message: "Η λήξη πρέπει να είναι μετά την έναρξη." });
      return;
    }

    if (previous?.weekday === period.weekday && previous.closesAt > period.opensAt) {
      context.addIssue({
        code: "custom",
        message: "Τα διαστήματα της ίδιας ημέρας δεν μπορούν να επικαλύπτονται.",
      });
      return;
    }

    previous = period;
  }
});

export async function getOfficeHours(request, response) {
  try {
    const { rows } = await pool.query(
      `SELECT doctor.appointment_minutes AS "appointmentMinutes",
              hours.weekday,
              left(hours.opens_at::text, 5) AS "opensAt",
              left(hours.closes_at::text, 5) AS "closesAt"
       FROM doctors AS doctor
       LEFT JOIN doctor_office_hours AS hours ON hours.doctor_id = doctor.id
       WHERE doctor.id = $1
       ORDER BY hours.weekday, hours.opens_at`,
      [request.doctorId],
    );

    if (!rows.length) {
      return response.status(404).json({ error: "Δεν βρέθηκε ο λογαριασμός ιατρού." });
    }

    return response.json({
      appointmentMinutes: rows[0].appointmentMinutes,
      hours: rows
        .filter(({ weekday }) => weekday !== null)
        .map(({ weekday, opensAt, closesAt }) => ({ weekday, opensAt, closesAt })),
    });
  } catch (error) {
    console.error("Office hours read failed:", error.code ?? error.name);
    return response.status(500).json({ error: "Η φόρτωση του ωραρίου απέτυχε." });
  }
}

export async function putOfficeHours(request, response) {
  const parsed = officeHoursSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Έλεγξε το ωράριο.",
    });
  }

  const { appointmentMinutes, hours } = parsed.data;
  const { doctorId } = request;
  let client;
  let connectionError;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const result = await client.query(
      "UPDATE doctors SET appointment_minutes = $1 WHERE id = $2",
      [appointmentMinutes, doctorId],
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");
      return response.status(404).json({ error: "Δεν βρέθηκε ο λογαριασμός ιατρού." });
    }

    await client.query("DELETE FROM doctor_office_hours WHERE doctor_id = $1", [doctorId]);
    await client.query(
      `INSERT INTO doctor_office_hours (doctor_id, weekday, opens_at, closes_at)
       SELECT $1, period.weekday, period."opensAt", period."closesAt"
       FROM jsonb_to_recordset($2::jsonb)
         AS period(weekday smallint, "opensAt" time, "closesAt" time)`,
      [doctorId, JSON.stringify(hours)],
    );
    await client.query("COMMIT");
    return response.status(204).end();
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        connectionError = rollbackError;
      }
    }

    console.error("Office hours save failed:", error.code ?? error.name);
    return response.status(500).json({ error: "Η αποθήκευση του ωραρίου απέτυχε." });
  } finally {
    client?.release(connectionError);
  }
}
