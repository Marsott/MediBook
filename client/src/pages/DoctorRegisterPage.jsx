import { useEffect, useState } from "react";
import SearchableSelect from "../components/SearchableSelect.jsx";
import SiteHeader from "../components/SiteHeader.jsx";

export default function DoctorRegisterPage() {
  const [catalogs, setCatalogs] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCatalogs() {
      try {
        const response = await fetch("/api/doctor-auth/catalogs", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load registration catalogs");

        const data = await response.json();
        if (!Array.isArray(data?.specialties) || !Array.isArray(data?.areas)) {
          throw new Error("Unexpected catalog response");
        }

        if (!controller.signal.aborted) setCatalogs(data);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      }
    }

    loadCatalogs();
    return () => controller.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError("");

    if (!fields.specialtyId || !fields.areaId) {
      setError("Επίλεξε ειδικότητα και περιοχή ιατρείου.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/doctor-auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });

      if (response.status === 201) {
        window.location.replace("/doctor/login");
        return;
      }

      const result = await response.json().catch(() => null);
      setError(result?.error ?? "Η εγγραφή δεν ολοκληρώθηκε.");
    } catch {
      setError("Δεν ήταν δυνατή η επικοινωνία με τον server.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="auth-page">
        <h1>Εγγραφή ιατρού</h1>

        {loadError && <p role="alert">Δεν ήταν δυνατή η φόρτωση των επιλογών.</p>}
        {!catalogs && !loadError && <p role="status">Φόρτωση επιλογών…</p>}

        {catalogs && (
          <form className="auth-form" method="post" onSubmit={handleSubmit}>
            <label className="form-field">
              Ονοματεπώνυμο
              <input name="fullName" autoComplete="name" maxLength={150} required />
            </label>
            <label className="form-field">
              ΑΜΚΑ
              <input name="amka" inputMode="numeric" autoComplete="username"
                pattern="[0-9]{11}" maxLength={11} required />
            </label>
            <label className="form-field">
              Κωδικός
              <input name="password" type="password" autoComplete="new-password"
                minLength={15} maxLength={128} required />
            </label>

            <SearchableSelect
              name="specialtyId" label="Ειδικότητα"
              items={catalogs.specialties} suggestedNames={[]}
            />
            <SearchableSelect
              name="areaId" label="Περιοχή ιατρείου"
              items={catalogs.areas} suggestedNames={[]}
            />

            <label className="form-field">
              Διεύθυνση ιατρείου
              <input name="practiceAddress" autoComplete="street-address"
                placeholder="Οδός, αριθμός, Τ.Κ." maxLength={255} required />
            </label>
            <label className="form-field">
              Τηλέφωνο ιατρείου
              <input name="phone" type="tel" autoComplete="tel" maxLength={30} required />
            </label>
            <label className="form-field">
              Επαγγελματικό email
              <input name="email" type="email" autoComplete="email" maxLength={254} required />
            </label>

            <button type="submit" className="button button-primary" disabled={isSubmitting}>
              {isSubmitting ? "Γίνεται εγγραφή…" : "Εγγραφή ιατρού"}
            </button>
          </form>
        )}

        {error && <p role="alert">{error}</p>}
        <p>Έχεις λογαριασμό ιατρού; <a href="/doctor/login">Σύνδεση</a></p>
      </main>
    </>
  );
}