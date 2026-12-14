import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";

export default function PatientPage() {
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    async function checkSession() {
      try {
        const response = await fetch("/api/auth/me", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          window.location.replace("/login");
          return;
        }

        if (!response.ok) {
          setStatus("error");
          return;
        }

        const session = await response.json();

        if (!controller.signal.aborted) {
          setStatus(typeof session?.patientId === "string" ? "ready" : "error");
        }
      } catch {
        if (!controller.signal.aborted) {
          setStatus("error");
        }
      }
    }

    checkSession();

    return () => controller.abort();
  }, []);

  return (
    <>
      <SiteHeader sessionStatus={status} />
      <main className="auth-page">
        <h1>Περιοχή ασθενούς</h1>
        {status === "loading" && <p role="status">Έλεγχος σύνδεσης…</p>}
        {status === "error" && (
          <p role="alert">Δεν ήταν δυνατός ο έλεγχος της σύνδεσης.</p>
        )}
       {status === "ready" && <a href="/">Αναζήτηση γιατρού</a>}
      </main>
    </>
  );
}