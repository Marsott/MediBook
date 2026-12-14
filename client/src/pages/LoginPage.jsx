import { useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";

export default function LoginPage({ isDoctor = false }) {
  const endpoint = isDoctor ? "/api/doctor-auth/login" : "/api/auth/login";
  const registerPath = isDoctor ? "/doctor/register" : "/register";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const fields = new FormData(form);

    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amka: fields.get("amka"),
          password: fields.get("password"),
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.message) {
        setError(result?.error ?? "Η σύνδεση δεν ολοκληρώθηκε.");
        return;
      }

      window.location.replace("/");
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
        <h1>{isDoctor ? "Σύνδεση ιατρού" : "Σύνδεση"}</h1>

        <form className="auth-form" method="post" onSubmit={handleSubmit}>
          <label className="form-field">
            ΑΜΚΑ
            <input
              name="amka"
              type="text"
              inputMode="numeric"
              autoComplete="username"
              pattern="[0-9]{11}"
              maxLength={11}
              required
            />
          </label>

          <label className="form-field">
            Κωδικός
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              required
            />
          </label>

          <button
            className="button button-primary"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Γίνεται σύνδεση…" : "Σύνδεση"}
          </button>
        </form>

        {error && <p role="alert">{error}</p>}
        <p role="status">{message}</p>
        <p>Δεν έχεις λογαριασμό; <a href={registerPath}>Κάνε εγγραφή</a></p>
      </main>
    </>
  );
}
