import { useEffect, useState } from "react";
import SearchableSelect from "./SearchableSelect.jsx";

export default function DoctorSearchFilters() {
  const [catalogs, setCatalogs] = useState(null);
  const [hasError, setHasError] = useState(false);
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    async function loadCatalogs() {
      try {
        const [specialtiesResponse, areasResponse] = await Promise.all([
          fetch("/api/specialties", options),
          fetch("/api/areas", options),
        ]);

        if (controller.signal.aborted) return;

        if (specialtiesResponse.status === 401 || areasResponse.status === 401) {
          setRequiresLogin(true);
          return;
        }

        if (!specialtiesResponse.ok || !areasResponse.ok) {
          throw new Error("Could not load search filters");
        }

        const [specialties, areas] = await Promise.all([
          specialtiesResponse.json(),
          areasResponse.json(),
        ]);

        if (!Array.isArray(specialties) || !Array.isArray(areas)) {
          throw new Error("Unexpected catalog response");
        }

        if (!controller.signal.aborted) setCatalogs({ specialties, areas });
      } catch {
        if (!controller.signal.aborted) setHasError(true);
      }
    }

    loadCatalogs();
    return () => controller.abort();
  }, []);

  function handleSearch(event) {
    event.preventDefault();

    const fields = new FormData(event.currentTarget);
    const specialty = catalogs.specialties.find(({ id }) =>
      String(id) === fields.get("specialtyId"),
    );
    const area = catalogs.areas.find(({ id }) =>
      String(id) === fields.get("areaId"),
    );

    if (!specialty || !area) {
      setSearchError("Επίλεξε ειδικότητα και περιοχή.");
      return;
    }

    const params = new URLSearchParams({
      specialtyId: String(specialty.id),
      areaId: String(area.id),
    });

    window.location.assign(`/doctors?${params}`);
  }

  if (requiresLogin) {
    return (
      <a className="button button-primary" href="/login">
        Σύνδεση για αναζήτηση
      </a>
    );
  }

  if (hasError) {
    return <p role="alert">Δεν ήταν δυνατή η φόρτωση των φίλτρων.</p>;
  }

  if (!catalogs) {
    return <p role="status">Φόρτωση ειδικοτήτων και περιοχών…</p>;
  }

  return (
    <>
      <form onSubmit={handleSearch}>
        <SearchableSelect
          name="specialtyId"
          label="Ειδικότητα"
          items={catalogs.specialties}
          suggestedNames={[
            "Εσωτερική Παθολογία",
            "Καρδιολογία",
            "Δερματολογία και Αφροδισιολογία",
          ]}
        />

        <SearchableSelect
          name="areaId"
          label="Περιοχή"
          items={catalogs.areas}
          suggestedNames={[
            "Δήμος Χαλανδρίου",
            "Νέα Ερυθραία · Δήμος Κηφισιάς",
            "Κερατέα · Δήμος Λαυρεωτικής",
          ]}
        />

        <button className="search-button" type="submit">
          Αναζήτηση
        </button>
      </form>

      {searchError && <p role="alert">{searchError}</p>}
    </>
  );
}
