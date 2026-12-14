import { useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";

export default function RegisterPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const fields = new FormData(form);
    const amka = fields.get("amka");
    const password = fields.get("password");

    setError("");
    setMessage("");

    if (password !== fields.get("confirmPassword")) {
      setError("Οι κωδικοί δεν ταιριάζουν.");
      return;
    }
    
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amka, password }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.message) {
        setError(result?.error ?? "Η εγγραφή δεν ολοκληρώθηκε.");
        return;
      }

      window.location.assign("/login"); 

      form.reset();
      setMessage(result.message);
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
      <a href="/">← Αρχική σελίδα</a>
      <h1>Δημιουργία λογαριασμού</h1>

      <form className="auth-form" method="post" onSubmit={handleSubmit}>
        <label className="form-field">
          ΑΜΚΑ
          <input
            name="amka"
            type="text"
            inputMode="numeric"
            pattern="[0-9]{11}"
            maxLength={11}
            aria-describedby="amka-hint"
            required
          />
        </label>
        <small id="amka-hint">Ακριβώς 11 ψηφία.</small>

        <label className="form-field">
          Κωδικός
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={15}
            maxLength={128}
            aria-describedby="password-hint"
            required
          />
        </label>
        <small id="password-hint">Από 15 έως 128 χαρακτήρες.</small>

        <label className="form-field">
          Επιβεβαίωση κωδικού
          <input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            maxLength={128}
            required
          />
        </label>

        <button
          className="button button-primary"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Γίνεται εγγραφή…" : "Εγγραφή"}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
      <p role="status">{message}</p>

    <p>Είσαι ιατρός; <a href="/doctor/register">Εγγραφή ιατρού</a></p>
    </main>
    </>
  );
}