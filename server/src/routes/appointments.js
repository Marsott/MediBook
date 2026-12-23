import { z } from "zod";
import { findAvailableSlots } from "../db/availableSlots.js";
import { databaseId } from "../db/databaseId.js";
import { pool } from "../db/pool.js";

const slotTime = z.iso.datetime({ precision: 3 }).refine((value) => !value.startsWith("0000"));

const bookingSchema = z.object({
  doctorId: databaseId,
  startsAt: slotTime,
  endsAt: slotTime,
  reason: z.string().trim().min(1).max(500),
});

export async function getDoctorAvailability(request, response) {
  const doctorId = request.params.doctorId;

  if (!databaseId.safeParse(doctorId).success) {
    return response.status(400).json({ error: "Ο ιατρός που επέλεξες είναι άκυρος." });
  }

  try {
    const { rows: [doctor] } = await pool.query(
      `SELECT doctor.full_name AS "fullName",
              doctor.practice_address AS "practiceAddress",
              specialty.name AS "specialtyName",
              area.name AS "areaName",
              municipality.name AS "municipalityName"
       FROM doctors AS doctor
       JOIN specialties AS specialty ON specialty.id = doctor.specialty_id
       JOIN areas AS area ON area.id = doctor.area_id
       LEFT JOIN areas AS municipality ON municipality.id = area.municipality_id
       WHERE doctor.id = $1`,
      [doctorId],
    );

    if (!doctor) return response.status(404).json({ error: "Ο ιατρός δεν βρέθηκε." });

    const availability = await findAvailableSlots(pool, doctorId);
    return response.json({ doctor, ...availability });
  } catch (error) {
    console.error("Doctor availability read failed:", error.code ?? error.name);
    return response.status(500).json({ error: "Η φόρτωση της διαθεσιμότητας απέτυχε." });
  }
}

export async function bookAppointment(request, response) {
  const parsed = bookingSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      error: "Επίλεξε διαθέσιμη ώρα και γράψε τον λόγο επίσκεψης (έως 500 χαρακτήρες).",
    });
  }

  const { doctorId, startsAt, endsAt, reason } = parsed.data;
  let client;
  let connectionError;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // The doctor's row also locks concurrent changes to the office hours.
    const doctor = await client.query("SELECT id FROM doctors WHERE id = $1 FOR NO KEY UPDATE", [doctorId]);

    if (doctor.rowCount === 0) {
      await client.query("ROLLBACK");
      return response.status(404).json({ error: "Ο ιατρός δεν βρέθηκε." });
    }

    const { slots: [slot] } = await findAvailableSlots(client, doctorId, startsAt);
    if (!slot || slot.endsAt.toISOString() !== endsAt) {
      await client.query("ROLLBACK");
      return response.status(409).json({ error: "Η ώρα δεν είναι πια διαθέσιμη. Επίλεξε άλλη ώρα." });
    }

    const { rows: [savedSlot] } = await client.query(
      `INSERT INTO availability_slots (doctor_id, starts_at, ends_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (doctor_id, starts_at, ends_at)
       DO UPDATE SET ends_at = EXCLUDED.ends_at
       RETURNING id`,
      [doctorId, slot.startsAt, slot.endsAt],
    );

    const { rows: [appointment] } = await client.query(
      "INSERT INTO appointments (patient_id, slot_id, reason) VALUES ($1, $2, $3) RETURNING id",
      [request.patientId, savedSlot.id, reason],
    );
    await client.query("COMMIT");

    return response.status(201).json({
      id: appointment.id,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        connectionError = rollbackError;
      }
    }

    if (error.constraint === "uq_appointments_active_slot") {
      return response.status(409).json({ error: "Η ώρα δεν είναι πια διαθέσιμη. Επίλεξε άλλη ώρα." });
    }

    if (error.constraint === "fk_appointments_patient") {
      return response.status(401).json({ error: "Χρειάζεται να συνδεθείς ως ασθενής." });
    }

    console.error("Appointment booking failed:", error.code ?? error.name);
    return response.status(500).json({ error: "Η κράτηση του ραντεβού απέτυχε." });
  } finally {
    client?.release(connectionError);
  }
}

export async function listPatientAppointments(request, response) {
  try {
    const { rows } = await pool.query(
      `SELECT appointment.id,
              appointment.status,
              doctor.full_name AS "doctorName",
              specialty.name AS "specialtyName",
              doctor.practice_address AS "practiceAddress",
              slot.starts_at AS "startsAt",
              slot.ends_at AS "endsAt",
              (appointment.status = 'scheduled'
                AND slot.starts_at > statement_timestamp()) AS "canCancel"
       FROM appointments AS appointment
       JOIN availability_slots AS slot ON slot.id = appointment.slot_id
       JOIN doctors AS doctor ON doctor.id = slot.doctor_id
       JOIN specialties AS specialty ON specialty.id = doctor.specialty_id
       WHERE appointment.patient_id = $1
       ORDER BY slot.starts_at DESC, appointment.id DESC`,
      [request.patientId],
    );

    return response.json(rows);
  } catch (error) {
    console.error("Patient appointments read failed:", error.code ?? error.name);
    return response.status(500).json({ error: "Η φόρτωση των ραντεβού απέτυχε." });
  }
}

export async function cancelPatientAppointment(request, response) {
  const { appointmentId } = request.params;
  const { patientId } = request;

  if (!databaseId.safeParse(appointmentId).success) {
    return response.status(400).json({ error: "Ο αριθμός ραντεβού είναι άκυρος." });
  }

  try {
    const updated = await pool.query(
      `UPDATE appointments AS appointment
       SET status = 'cancelled', cancelled_at = statement_timestamp()
       FROM availability_slots AS slot
       WHERE appointment.id = $1 AND appointment.patient_id = $2
         AND appointment.slot_id = slot.id
         AND appointment.status = 'scheduled'
         AND slot.starts_at > statement_timestamp()`,
      [appointmentId, patientId],
    );

    if (updated.rowCount === 1) return response.status(204).end();

    const { rows: [appointment] } = await pool.query(
      "SELECT status FROM appointments WHERE id = $1 AND patient_id = $2",
      [appointmentId, patientId],
    );

    if (!appointment) return response.status(404).json({ error: "Το ραντεβού δεν βρέθηκε." });
    if (appointment.status === "cancelled") return response.status(204).end();

    return response.status(409).json({ error: "Η ώρα του ραντεβού έχει ήδη φτάσει ή περάσει." });
  } catch (error) {
    console.error("Appointment cancellation failed:", error.code ?? error.name);
    return response.status(500).json({ error: "Η ακύρωση του ραντεβού απέτυχε." });
  }
}
