import { useEffect, useRef, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";

const dayNames = [
  "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή",
];

export default function DoctorPage() {
  const [status, setStatus] = useState("loading");
  const [appointmentMinutes, setAppointmentMinutes] = useState("30");
  const [hours, setHours] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const nextId = useRef(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOfficeHours() {
      try {
        const response = await fetch("/api/doctor/office-hours", {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (response.status === 401) {
          window.location.replace("/doctor/login");
          return;
        }

        if (!response.ok) throw new Error("Could not load office hours");

        const data = await response.json();

        if (!controller.signal.aborted) {
          nextId.current = data.hours.length;
          setHours(data.hours.map((period, index) => ({ ...period, id: index })));
          setAppointmentMinutes(String(data.appointmentMinutes));
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    loadOfficeHours();
    return () => controller.abort();
  }, []);

  function addPeriod(weekday) {
    const id = nextId.current++;
    setNotice(null);
    setHours((current) => [...current, { id, weekday, opensAt: "", closesAt: "" }]);
  }

  function updatePeriod(id, field, value) {
    setHours((current) => current.map((period) =>
      period.id === id ? { ...period, [field]: value } : period,
    ));
  }

  function removePeriod(id) {
    setNotice(null);
    setHours((current) => current.filter((period) => period.id !== id));
  }

  async function handleSave(event) {
    event.preventDefault();
    setNotice(null);
    setIsSaving(true);

    try {
      const response = await fetch("/api/doctor/office-hours", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentMinutes: Number(appointmentMinutes),
          hours: hours.map(({ weekday, opensAt, closesAt }) => ({ weekday, opensAt, closesAt })),
        }),
      });

      if (response.status === 401) {
        window.location.replace("/doctor/login");
        return;
      }

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setNotice({ error: true, message: result?.error ?? "Η αποθήκευση απέτυχε." });
        return;
      }

      setNotice({ error: false, message: "Το ωράριο αποθηκεύτηκε." });
    } catch {
      setNotice({ error: true, message: "Δεν ήταν δυνατή η επικοινωνία με τον server." });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <SiteHeader sessionStatus={status} logoutEndpoint="/api/doctor-auth/logout" />
      <main className="auth-page doctor-hours-page">
        <h1>Περιοχή ιατρού</h1>
        {status === "loading" && <p role="status">Φόρτωση ωραρίου…</p>}
        {status === "error" && <p role="alert">Δεν ήταν δυνατή η φόρτωση του ωραρίου.</p>}

        {status === "ready" && (
          <form className="auth-form" onSubmit={handleSave} onChange={() => setNotice(null)}>
            <fieldset className="doctor-hours-fields" disabled={isSaving}>
              <legend>Εβδομαδιαίο ωράριο ιατρείου</legend>
              <p>Ώρα Ελλάδας. Για σπαστό ωράριο πρόσθεσε περισσότερα διαστήματα την ίδια μέρα.</p>

              <label className="form-field">
                Διάρκεια ραντεβού (λεπτά)
                <input
                  type="number" min={1} max={1440} required
                  value={appointmentMinutes}
                  onChange={(event) => setAppointmentMinutes(event.target.value)}
                />
              </label>

              {dayNames.map((day, index) => {
                const weekday = index + 1;
                const periods = hours.filter((period) => period.weekday === weekday);

                return (
                  <fieldset key={day} className="doctor-hours-day">
                    <legend>{day}</legend>
                    {periods.length === 0 && <p>Κλειστό</p>}

                    {periods.map((period, periodIndex) => (
                      <div key={period.id} className="doctor-hours-row">
                        <label className="form-field">
                          Από
                          <input
                            type="time" required value={period.opensAt}
                            onChange={(event) => updatePeriod(period.id, "opensAt", event.target.value)}
                          />
                        </label>
                        <label className="form-field">
                          Έως
                          <input
                            type="time" required value={period.closesAt}
                            onChange={(event) => updatePeriod(period.id, "closesAt", event.target.value)}
                          />
                        </label>
                        <button
                          type="button" className="button button-secondary button-small"
                          aria-label={`Αφαίρεση διαστήματος ${periodIndex + 1}, ${day}`}
                          onClick={() => removePeriod(period.id)}
                        >
                          Αφαίρεση
                        </button>
                      </div>
                    ))}

                    <button
                      type="button" className="button button-secondary button-small"
                      aria-label={`Προσθήκη ωρών για ${day}`}
                      onClick={() => addPeriod(weekday)}
                    >
                      Προσθήκη ωρών
                    </button>
                  </fieldset>
                );
              })}

              <button type="submit" className="button button-primary">
                {isSaving ? "Αποθήκευση…" : "Αποθήκευση ωραρίου"}
              </button>
            </fieldset>

            {notice && <p role={notice.error ? "alert" : "status"}>{notice.message}</p>}
          </form>
        )}
      </main>
    </>
  );
}
