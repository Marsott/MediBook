import { z } from "zod";
import { databaseId } from "../db/databaseId.js";
import { pool } from "../db/pool.js";

const searchSchema = z.object({
  specialtyId: databaseId,
  areaId: databaseId,
});

export async function searchDoctors(request, response) {
  const parsed = searchSchema.safeParse(request.query);

  if (!parsed.success) {
    return response.status(400).json({
      error: "Επίλεξε έγκυρη ειδικότητα και περιοχή.",
    });
  }

  const { specialtyId, areaId } = parsed.data;

  try {
    const { rows } = await pool.query(
      `SELECT doctor.id,
              doctor.full_name AS "fullName",
              doctor.practice_address AS "practiceAddress",
              specialty.name AS "specialtyName",
              area.name AS "areaName",
              municipality.name AS "municipalityName"
       FROM doctors AS doctor
       JOIN specialties AS specialty ON specialty.id = doctor.specialty_id
       JOIN areas AS area ON area.id = doctor.area_id
       LEFT JOIN areas AS municipality ON municipality.id = area.municipality_id
       WHERE doctor.specialty_id = $1
         AND (area.id = $2 OR area.municipality_id = $2)
       ORDER BY doctor.full_name, doctor.id`,
      [specialtyId, areaId],
    );

    return response.json(rows);
  } catch (error) {
    console.error("Doctor search failed:", error.code ?? error.name);

    return response.status(500).json({
      error: "Η αναζήτηση δεν ολοκληρώθηκε.",
    });
  }
}
