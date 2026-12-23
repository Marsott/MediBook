import { useEffect, useState } from "react";
import { formatAppointmentDay, formatAppointmentTime } from "../appointmentDateTime.js";

function AppointmentItem({ appointment, confirming, cancelling, onSelect, onDismiss, onCancel }) {
  const { doctorName, specialtyName, practiceAddress, startsAt, endsAt, status, canCancel } = appointment;

  return (
    <li className="appointment-item">
      <div>
        <h4>{doctorName}</h4>
        <p>{specialtyName}</p>
        <p>
          <time dateTime={startsAt}>{formatAppointmentDay(startsAt)}</time>
          {" · "}
          <strong>
            <time dateTime={startsAt}>{formatAppointmentTime(startsAt)}</time>
            {" – "}
            <time dateTime={endsAt}>{formatAppointmentTime(endsAt)}</time>
          </strong>
        </p>
        {practiceAddress && <p>{practiceAddress}</p>}
        {!canCancel && (
          <p>
            {status === "cancelled"
              ? <strong className="appointment-cancelled">Ακυρωμένο</strong>
              : "Παρελθόν ραντεβού"}
          </p>
        )}
      </div>

      {canCancel && confirming && (
        <div className="appointment-confirmation">
          <p>Να ακυρωθεί αυτό το ραντεβού;</p>
          <div>
            <button type="button" className="button button-secondary button-small" disabled={cancelling} onClick={onDismiss}>
              Διατήρηση
            </button>
            <button type="button" className="button button-primary button-small" disabled={cancelling} onClick={onCancel}>
              {cancelling ? "Ακύρωση…" : "Ναι, ακύρωσέ το"}
            </button>
          </div>
        </div>
      )}
      {canCancel && !confirming && (
        <button
          type="button"
          className="button button-secondary button-small"
          disabled={cancelling}
          onClick={onSelect}
          aria-label={`Ακύρωση ραντεβού με ${doctorName}, ${formatAppointmentDay(startsAt)} στις ${formatAppointmentTime(startsAt)}`}
        >
          Ακύρωση ραντεβού
        </button>
      )}
    </li>
  );
}

export default function PatientAppointments() {
  const [view, setView] = useState({ status: "loading" });
  const [reload, setReload] = useState(0);
  const [cancelId, setCancelId] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    if (reload === 0 && window.location.hash === "#my-appointments") {
      document.getElementById("my-appointments")?.scrollIntoView();
    }

    async function loadAppointments() {
      try {
        const response = await fetch("/api/appointments", { signal: controller.signal });
        if (controller.signal.aborted) return;

        if (response.status === 401) {
          setView({ status: "guest" });
          return;
        }

        if (!response.ok) throw new Error("Could not load appointments");
        const appointments = await response.json();
        if (!controller.signal.aborted) setView({ status: "ready", appointments });
      } catch {
        if (!controller.signal.aborted) setView({ status: "error" });
      }
    }

    loadAppointments();
    return () => controller.abort();
  }, [reload]);

  function reloadAppointments() {
    setView({ status: "loading" });
    setReload((current) => current + 1);
  }

  async function cancelAppointment(appointmentId) {
    if (isCancelling) return;
    setIsCancelling(true);
    setCancelError("");

    try {
      const response = await fetch(`/api/appointments/${encodeURIComponent(appointmentId)}/cancel`, {
        method: "PATCH",
      });

      if (response.status === 401) {
        setView({ status: "guest" });
        return;
      }

      if (response.status === 204) {
        setView((current) => ({
          status: "ready",
          appointments: current.appointments.map((appointment) =>
            appointment.id === appointmentId
              ? { ...appointment, status: "cancelled", canCancel: false }
              : appointment,
          ),
        }));
        setCancelId(null);
        return;
      }

      const data = await response.json().catch(() => null);
      setCancelError(data?.error ?? "Η ακύρωση απέτυχε.");
      if (response.status === 404 || response.status === 409) {
        setCancelId(null);
        reloadAppointments();
      }
    } catch {
      setCancelError("Η ακύρωση απέτυχε. Δοκίμασε ξανά.");
    } finally {
      setIsCancelling(false);
    }
  }

  const appointments = view.appointments ?? [];
  const upcoming = appointments.filter(({ canCancel }) => canCancel).reverse();
  const groups = [
    { title: "Επόμενα ραντεβού", items: upcoming },
    { title: "Ιστορικό", items: appointments.filter(({ canCancel }) => !canCancel) },
  ];

  return (
    <section className="section-inner patient-appointments" id="my-appointments" aria-labelledby="my-appointments-title">
      <h2 id="my-appointments-title">Τα ραντεβού μου</h2>
      {cancelError && <p role="alert">{cancelError}</p>}
      {view.status === "loading" && <p role="status">Φόρτωση ραντεβού…</p>}
      {view.status === "guest" && <a className="button button-primary" href="/login">Σύνδεση για προβολή ραντεβού</a>}
      {view.status === "error" && (
        <>
          <p role="alert">Δεν ήταν δυνατή η φόρτωση των ραντεβού.</p>
          <button type="button" className="button button-secondary" onClick={reloadAppointments}>Δοκίμασε ξανά</button>
        </>
      )}
      {view.status === "ready" && upcoming.length === 0 && (
        <p role="status">Δεν υπάρχουν προγραμματισμένα ραντεβού.</p>
      )}

      {groups.filter(({ items }) => items.length > 0).map(({ title, items }) => (
        <div key={title} className="appointment-group">
          <h3>{title}</h3>
          <ul className="appointment-list">
            {items.map((appointment) => (
              <AppointmentItem
                key={appointment.id}
                appointment={appointment}
                confirming={cancelId === appointment.id}
                cancelling={isCancelling}
                onSelect={() => { setCancelError(""); setCancelId(appointment.id); }}
                onDismiss={() => setCancelId(null)}
                onCancel={() => cancelAppointment(appointment.id)}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
