BEGIN;

ALTER TABLE availability_slots
    DROP CONSTRAINT uq_availability_slots_doctor_start,
    ADD CONSTRAINT uq_availability_slots_doctor_interval
        UNIQUE (doctor_id, starts_at, ends_at);

COMMIT;
