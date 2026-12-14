BEGIN;

ALTER TABLE doctors
    ADD COLUMN appointment_minutes SMALLINT NOT NULL DEFAULT 30,
    ADD CONSTRAINT chk_doctors_appointment_minutes
        CHECK (appointment_minutes BETWEEN 1 AND 1440);

CREATE TABLE doctor_office_hours (
    doctor_id BIGINT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    weekday SMALLINT NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    opens_at TIME(0) NOT NULL,
    closes_at TIME(0) NOT NULL,

    PRIMARY KEY (doctor_id, weekday, opens_at),
    CHECK (opens_at < closes_at AND closes_at < TIME '24:00')
);

COMMIT;
