import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";

export default function DoctorResultsPage() {
  const params = new URLSearchParams(window.location.search);
  const specialtyId = params.get("specialtyId");
  const areaId = params.get("areaId");
  const filters = new URLSearchParams({ specialtyId, areaId }).toString();
  const hasFilters = Boolean(specialtyId && areaId);
  const [result, setResult] = useState({ status: "loading" });

  useEffect(() => {
    if (!hasFilters) return;

    const controller = new AbortController();

    async function loadDoctors() {
      try {
        const response = await fetch(`/api/doctors?${filters}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (response.status === 401) {
          setResult({ status: "guest" });
          return;
        }

        if (!response.ok) {
          const data = await response.json().catch(() => null);
          throw new Error(data?.error ?? "Δεν ήταν δυνατή η αναζήτηση ιατρών.");
        }

        const doctors = await response.json();
        if (!controller.signal.aborted) setResult({ status: "ready", doctors });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ status: "error", message: error.message });
      }
    }

    loadDoctors();
    return () => controller.abort();
  }, [filters, hasFilters]);

  return (
    <>
      <SiteHeader />
      <main className="section-inner doctor-search-page">
        <a href="/#doctor-search-title">Αλλαγή αναζήτησης</a>
        <h1>Αποτελέσματα αναζήτησης ιατρών</h1>

        {!hasFilters && <p>Επίλεξε ειδικότητα και περιοχή στην αρχική σελίδα.</p>}
        {hasFilters && result.status === "loading" && <p role="status">Αναζήτηση ιατρών…</p>}
        {result.status === "error" && <p role="alert">{result.message}</p>}
        {result.status === "guest" && (
          <a className="button button-primary" href="/login">Σύνδεση για αναζήτηση</a>
        )}

        {result.status === "ready" && (
          result.doctors.length === 0 ? (
            <p role="status">Δεν βρέθηκαν ιατροί για αυτά τα φίλτρα.</p>
          ) : (
            <>
              <p role="status">Αποτελέσματα: {result.doctors.length}</p>
              <ul className="doctor-results">
                {result.doctors.map((doctor) => (
                  <li key={doctor.id} className="doctor-result">
                    <div>
                      <h2>{doctor.fullName}</h2>
                      <p>{doctor.specialtyName}</p>
                      <p>
                        {doctor.areaName}
                        {doctor.municipalityName && ` · ${doctor.municipalityName}`}
                      </p>
                      {doctor.practiceAddress && <p>{doctor.practiceAddress}</p>}
                    </div>
                    <a
                      className="button button-primary"
                      href={`/doctor-booking?${filters}&doctorId=${encodeURIComponent(doctor.id)}`}
                      aria-label={`Διαθέσιμες ώρες για ${doctor.fullName}`}
                    >
                      Δες διαθέσιμες ώρες
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )
        )}
      </main>
    </>
  );
}
