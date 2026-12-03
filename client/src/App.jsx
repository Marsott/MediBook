import "./App.css";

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
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="/" aria-label="MediBook αρχική σελίδα">
            <span className="brand-mark" aria-hidden="true">
              +
            </span>
            <span>MediBook</span>
          </a>

          <nav className="header-nav" aria-label="Κύρια πλοήγηση">
            <a href="#how-it-works">Πώς λειτουργεί</a>
            <a href="#benefits">Γιατί MediBook</a>
          </nav>

          <div className="header-actions">
            <a className="button button-quiet" href="/login">
              Σύνδεση
            </a>
            <a className="button button-primary button-small" href="/register">
              Εγγραφή
            </a>
          </div>
        </div>
      </header>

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
                <a className="button button-primary" href="/register">
                  Δημιουργία λογαριασμού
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

              <form
                className="search-card"
                aria-label="Προεπισκόπηση αναζήτησης ιατρού"
                onSubmit={(event) => event.preventDefault()}
              >
                <div className="card-heading">
                  <div>
                    <p>Νέο ραντεβού</p>
                    <h2>Βρες τον ιατρό σου</h2>
                  </div>
                  <span className="availability-status">Διαθέσιμο</span>
                </div>

                <label className="form-field">
                  <span>Ειδικότητα</span>
                  <select defaultValue="">
                    <option value="" disabled>
                      Επίλεξε ειδικότητα
                    </option>
                    <option>Καρδιολόγος</option>
                    <option>Δερματολόγος</option>
                    <option>Παθολόγος</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Περιοχή</span>
                  <select defaultValue="">
                    <option value="" disabled>
                      Επίλεξε περιοχή
                    </option>
                    <option>Αθήνα</option>
                    <option>Πειραιάς</option>
                    <option>Θεσσαλονίκη</option>
                  </select>
                </label>

                <button className="search-button" type="submit">
                  Αναζήτηση διαθέσιμων ωρών
                  <span aria-hidden="true">→</span>
                </button>
              </form>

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