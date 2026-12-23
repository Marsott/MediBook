import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import {
  formatAppointmentCalendarDay,
  formatAppointmentDay,
  formatAppointmentTime,
} from "../appointmentDateTime.js";

function groupSlotsByDay(dates, slots) {
  const days = new Map(dates.map((day) => [day, []]));
  for (const slot of slots) {
    days.get(slot.day).push(slot);
  }
  return days;
}

export default function DoctorBookingPage() {
  const params = new URLSearchParams(window.location.search);
  const doctorId = params.get("doctorId");
  const specialtyId = params.get("specialtyId");
  const areaId = params.get("areaId");
  const hasFilters = Boolean(specialtyId && areaId);
  const backUrl = hasFilters
    ? `/doctors?${new URLSearchParams({ specialtyId, areaId })}`
    : "/#doctor-search-title";
  const [role, setRole] = useState(null);
  const [availability, setAvailability] = useState({ status: "loading" });
  const [refresh, setRefresh] = useState(0);
  const [selectedDay, setSelectedDay] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    if (!doctorId) return;

    const controller = new AbortController();

    async function loadAvailability() {
      try {
        const response = await fetch(`/api/doctors/${encodeURIComponent(doctorId)}/availability`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (response.status === 401) {
          setAvailability({ status: "guest" });
          return;
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Η φόρτωση της διαθεσιμότητας απέτυχε.");
        if (!controller.signal.aborted) {
          setAvailability({
            status: "ready",
            doctor: data.doctor,
            days: groupSlotsByDay(data.days, data.slots),
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) setAvailability({ status: "error", message: error.message });
      }
    }

    loadAvailability();
    return () => controller.abort();
  }, [doctorId, refresh]);

  async function handleBooking(event) {
    event.preventDefault();
    if (isBooking || availability.status !== "ready" || !selectedSlot) return;

    const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
    if (!reason) {
      setBookingError("Συμπλήρωσε τον λόγο επίσκεψης.");
      return;
    }

    setBookingError("");
    setIsBooking(true);

    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId,
          startsAt: selectedSlot.startsAt,
          endsAt: selectedSlot.endsAt,
          reason,
        }),
      });

      if (response.status === 401) {
        setAvailability({ status: "guest" });
        return;
      }

      const data = await response.json();
      if (response.status === 409) {
        setStartsAt("");
        setBookingError(data.error);
        setAvailability((current) => ({ ...current, status: "refreshing" }));
        setRefresh((current) => current + 1);
        return;
      }

      if (!response.ok) throw new Error(data.error ?? "Η κράτηση του ραντεβού απέτυχε.");
      setConfirmation(data);
    } catch (error) {
      setBookingError(error.message);
    } finally {
      setIsBooking(false);
    }
  }

  const doctor = availability.doctor;
  const days = availability.days;
  const hasAvailableDays = days && [...days.values()].some((slots) => slots.length > 0);
  const times = days?.get(selectedDay) ?? [];
  const selectedSlot = times.find((time) => time.startsAt === startsAt);
  const isRefreshing = availability.status === "refreshing";

  return (
    <>
      <SiteHeader onAccountRoleChange={setRole} />
      <main className="section-inner doctor-search-page doctor-booking-page">
        <a href={backUrl}>{hasFilters ? "Πίσω στα αποτελέσματα" : "Αναζήτηση ιατρού"}</a>
        <h1>{doctor?.fullName ?? "Ραντεβού με ιατρό"}</h1>

        {!doctorId && <p>Επίλεξε έναν ιατρό από τα αποτελέσματα αναζήτησης.</p>}
        {doctorId && availability.status === "loading" && <p role="status">Φόρτωση διαθεσιμότητας…</p>}
        {availability.status === "error" && <p role="alert">{availability.message}</p>}
        {availability.status === "guest" && (
          <a className="button button-primary" href="/login">Σύνδεση ως ασθενής</a>
        )}

        {doctor && (
          <>
            <p>{doctor.specialtyName} · {doctor.areaName}{doctor.municipalityName && ` · ${doctor.municipalityName}`}</p>
            {doctor.practiceAddress && <p>{doctor.practiceAddress}</p>}
          </>
        )}

        {confirmation && (
          <div className="booking-card" role="status">
            <h2>Το ραντεβού καταχωρίστηκε</h2>
            <p>{formatAppointmentDay(confirmation.startsAt)}</p>
            <p>
              Έναρξη {formatAppointmentTime(confirmation.startsAt)}
              {" · Λήξη "}{formatAppointmentTime(confirmation.endsAt)}
            </p>
            <a href="/#my-appointments">Προβολή των ραντεβού μου</a>
          </div>
        )}

        {days && !confirmation && (
          <section className="booking-card" aria-labelledby="availability-title">
            <h2 id="availability-title">Διαθέσιμες ώρες</h2>
            {bookingError && <p role="alert">{bookingError}</p>}
            {isRefreshing && <p role="status">Ανανέωση διαθεσιμότητας…</p>}
            <form className="booking-form" onSubmit={handleBooking}>
              <fieldset disabled={isBooking || isRefreshing}>
                <legend>Ημέρα και ώρα Ελλάδας</legend>
                <fieldset>
                  <legend>Διάλεξε ημέρα</legend>
                  <div className="booking-days">
                    {[...days].map(([day, slots]) => {
                      const available = slots.length > 0;
                      const dateLabel = formatAppointmentDay(day);

                      return (
                        <label className="booking-day" key={day}>
                          <input
                            type="radio"
                            name="booking-day"
                            value={day}
                            aria-label={available ? dateLabel : `${dateLabel}, χωρίς διαθέσιμες ώρες`}
                            checked={available && selectedDay === day}
                            disabled={!available}
                            onChange={(event) => {
                              setSelectedDay(event.target.value);
                              setStartsAt("");
                              setBookingError("");
                            }}
                          />
                          <span>{formatAppointmentCalendarDay(day)}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                {hasAvailableDays ? (
                  <>
                    <label className="form-field">
                      Ώρα έναρξης
                      <select
                        required
                        disabled={times.length === 0}
                        value={selectedSlot?.startsAt ?? ""}
                        onChange={(event) => {
                          setStartsAt(event.target.value);
                          setBookingError("");
                        }}
                      >
                        <option value="">{times.length ? "Επίλεξε ώρα" : "Επίλεξε πρώτα ημέρα"}</option>
                        {times.map((slot) => (
                          <option key={slot.startsAt} value={slot.startsAt}>
                            {formatAppointmentTime(slot.startsAt)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {selectedSlot && (
                      <p role="status">
                        {formatAppointmentDay(selectedSlot.startsAt)}
                        {" · Έναρξη "}{formatAppointmentTime(selectedSlot.startsAt)}
                        {" · Λήξη "}{formatAppointmentTime(selectedSlot.endsAt)}
                      </p>
                    )}

                    {role === "patient" && (
                      <>
                        <label className="form-field">
                          Λόγος επίσκεψης
                          <textarea name="reason" rows={3} maxLength={500} required />
                        </label>
                        <button className="button button-primary" type="submit" disabled={isBooking || !selectedSlot}>
                          {isBooking ? "Καταχώριση…" : "Κλείσε ραντεβού"}
                        </button>
                      </>
                    )}
                    {role === "doctor" && <p>Η κράτηση γίνεται από λογαριασμό ασθενούς.</p>}
                  </>
                ) : (
                  <p role="status">Δεν υπάρχουν διαθέσιμες ώρες για τις επόμενες 14 ημέρες.</p>
                )}
              </fieldset>
            </form>
          </section>
        )}
      </main>
    </>
  );
}
