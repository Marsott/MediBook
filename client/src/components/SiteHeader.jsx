export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="/" aria-label="MediBook αρχική σελίδα">
          <span className="brand-mark" aria-hidden="true">
            +
          </span>
          <span>MediBook</span>
        </a>

        <nav className="header-nav" aria-label="Κύρια πλοήγηση">
          <a href="/#how-it-works">Πώς λειτουργεί</a>
          <a href="/#benefits">Γιατί MediBook</a>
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
  );
}