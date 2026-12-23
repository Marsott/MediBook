export async function findAvailableSlots(db, doctorId, startsAt = null) {
  const { rows } = await db.query(
    `WITH calendar AS (
       SELECT (statement_timestamp() AT TIME ZONE 'Europe/Athens')::date + day_offset AS day
       FROM generate_series(0, 13) AS days(day_offset)
     ),
     candidates AS (
       SELECT calendar.day, times.starts_at, times.starts_at + duration.value AS ends_at
       FROM doctors AS doctor
       JOIN doctor_office_hours AS hours ON hours.doctor_id = doctor.id
       JOIN calendar ON hours.weekday = EXTRACT(ISODOW FROM calendar.day)
       CROSS JOIN LATERAL (
         SELECT make_interval(mins => doctor.appointment_minutes) AS value
       ) AS duration
       CROSS JOIN LATERAL generate_series(
         (calendar.day + hours.opens_at) AT TIME ZONE 'Europe/Athens',
         ((calendar.day + hours.closes_at) AT TIME ZONE 'Europe/Athens') - duration.value,
         duration.value
       ) AS times(starts_at)
       WHERE doctor.id = $1
     ),
     available AS (
       SELECT day, starts_at, ends_at
       FROM candidates AS candidate
       WHERE candidate.starts_at > statement_timestamp()
         AND ($2::timestamptz IS NULL OR candidate.starts_at = $2::timestamptz)
         AND NOT EXISTS (
           SELECT 1
           FROM availability_slots AS slot
           JOIN appointments AS appointment ON appointment.slot_id = slot.id
           WHERE slot.doctor_id = $1 AND appointment.status = 'scheduled'
             AND slot.starts_at < candidate.ends_at AND slot.ends_at > candidate.starts_at
         )
     )
     SELECT to_char(calendar.day, 'YYYY-MM-DD') AS day,
            available.starts_at AS "startsAt", available.ends_at AS "endsAt"
     FROM calendar
     LEFT JOIN available ON available.day = calendar.day
     ORDER BY calendar.day, available.starts_at`,
    [doctorId, startsAt],
  );

  return {
    days: [...new Set(rows.map(({ day }) => day))],
    slots: rows.filter(({ startsAt }) => startsAt !== null),
  };
}
