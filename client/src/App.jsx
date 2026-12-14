import { useState } from "react";
import "./App.css";
import SiteHeader from "./components/SiteHeader.jsx";
import DoctorSearchFilters from "./components/DoctorSearchFilters.jsx";


const steps = [
  {
    number: "01",
    title: "Επίλεξε ειδικότητα",
    description:
      "Αναζήτησε τον κατάλληλο ιατρό με βάση την ειδικότητα που χρειάζεσαι."
  },
  {
    number: "02",
    title: "Βρες την περιοχή σου",
    description:
      "Περιόρισε τα αποτελέσματα στους ιατρούς που σε εξυπηρετούν γεωγραφικά."
  },
  {
    number: "03",
    title: "Κλείσε την ώρα σου",
    description:
      "Δες τις διαθέσιμες ώρες και επίλεξε εκείνη που ταιριάζει στο πρόγραμμά σου."
  }
];

const benefits = [
  {
    title: "Ξεκάθαρη διαθεσιμότητα",
    description:
      "Βλέπεις τις πραγματικά διαθέσιμες ημέρες και ώρες κάθε ιατρού."
  },
  {
    title: "Οργανωμένα ραντεβού",
    description:
      "Παρακολουθείς το πρόγραμμά σου ανά εβδομάδα ή μήνα."
  },
  {
    title: "Ελεγχόμενη πρόσβαση",
    description:
      "Τα προσωπικά δεδομένα και τα ραντεβού σου παραμένουν προστατευμένα."
  }
];

function App() {
  const [accountRole, setAccountRole] = useState("loading");
  const isDoctor = accountRole === "doctor";

  return (
    <div className="app-shell">
      <SiteHeader onAccountRoleChange={setAccountRole} />

      <main>


        <section className="hero">
          <div className="hero-inner">
            <div className="hero-content">
              <p className="eyebrow">
                <span aria-hidden="true"></span>
                Η υγεία σου, οργανωμένη
              </p>

              <h1>
                Το επόμενο ραντεβού σου,
                <strong> χωρίς αναμονή.</strong>
              </h1>

              <p className="hero-description">
                Βρες τον κατάλληλο ιατρό, έλεγξε τη διαθεσιμότητά του
                και κλείσε το ραντεβού σου μέσα σε λίγα απλά βήματα.
              </p>

              <div className="hero-actions">
                <a className="button button-primary" href="#doctor-search-title">
                  Αναζήτηση ιατρού
                </a>
                <a className="button button-secondary" href="#how-it-works">
                  Δες πώς λειτουργεί
                </a>
              </div>

              <ul className="trust-list" aria-label="Πλεονεκτήματα">
                <li>
                  <span aria-hidden="true">✓</span>
                  Εύκολη αναζήτηση
                </li>
                <li>
                  <span aria-hidden="true">✓</span>
                  Άμεση κράτηση
                </li>
                <li>
                  <span aria-hidden="true">✓</span>
                  Ασφαλής πρόσβαση
                </li>
              </ul>
            </div>

            <div className="hero-preview">
              <div className="preview-decoration" aria-hidden="true"></div>

              <section className="search-card" aria-labelledby="doctor-search-title">
                <div className="card-heading">
                  <div>
                    <p>Νέο ραντεβού</p>
                    <h2 id="doctor-search-title">Βρες τον ιατρό σου</h2>
                  </div>
                </div>

                <DoctorSearchFilters />
              </section>

              <div className="appointment-preview">
                <div className="doctor-avatar" aria-hidden="true">
                  ΕΠ
                </div>
                <div>
                  <strong>Επόμενο διαθέσιμο ραντεβού</strong>
                  <span>Τρίτη, 21 Οκτωβρίου · 18:30</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {accountRole !== "loading" && (
          <section className="section-inner doctor-invite" aria-labelledby="doctor-invite-title">
            <div className="doctor-invite-copy">
              <h2 id="doctor-invite-title">{isDoctor ? "Το ιατρείο σου" : "Είσαι ιατρός;"}</h2>
              {!isDoctor && (
                <p>
                  Δημιούργησε το προφίλ σου στο MediBook με την ειδικότητα
                  και τα στοιχεία του ιατρείου σου.
                </p>
              )}
            </div>

            <div className="doctor-invite-actions">
              {isDoctor ? (
                <a className="button button-primary" href="/doctor">Περιοχή ιατρού</a>
              ) : (
                <>
                  <a className="button button-primary" href="/doctor/register">
                    Εγγραφή ιατρού
                  </a>
                  <a className="button button-secondary" href="/doctor/login">
                    Σύνδεση ιατρού
                  </a>
                </>
              )}
            </div>
          </section>
        )}


        <section className="steps-section" id="how-it-works">
          <div className="section-inner">
            <div className="section-heading">
              <p className="section-label">Πώς λειτουργεί</p>
              <h2>Από την αναζήτηση στο ραντεβού σε τρία βήματα</h2>
              <p>
                Μία απλή διαδικασία σχεδιασμένη γύρω από τις ανάγκες
                του ασθενούς.
              </p>
            </div>

            <div className="steps-grid">
              {steps.map((step) => (
                <article className="step-card" key={step.number}>
                  <span className="step-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="benefits-section" id="benefits">
          <div className="section-inner">
            <div className="section-heading section-heading-left">
              <p className="section-label">Γιατί MediBook</p>
              <h2>Ένα σημείο για όλα τα ραντεβού σου</h2>
            </div>

            <div className="benefits-grid">
              {benefits.map((benefit) => (
                <article className="benefit-card" key={benefit.title}>
                  <span className="benefit-icon" aria-hidden="true">
                    +
                  </span>
                  <div>
                    <h3>{benefit.title}</h3>
                    <p>{benefit.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <a className="brand brand-footer" href="/">
            <span className="brand-mark" aria-hidden="true">
              +
            </span>
            <span>MediBook</span>
          </a>
          <p>Ψηφιακή οργάνωση ιατρικών ραντεβού.</p>
          <span>© 2026 MediBook</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
