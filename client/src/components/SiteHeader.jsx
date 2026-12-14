import { useEffect, useState } from "react";

export default function SiteHeader({
  sessionStatus,
  logoutEndpoint = "/api/auth/logout",
  onAccountRoleChange,
}) {
  const [checkedStatus, setCheckedStatus] = useState("loading");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const status = sessionStatus ?? checkedStatus;

  useEffect(() => {
    if (sessionStatus !== undefined) return;

    const controller = new AbortController();

    async function checkSession() {
      let role = null;

      try {
        const response = await fetch("/api/auth/session", { signal: controller.signal });
        const session = response.ok ? await response.json() : null;

        if (session?.role === "doctor" || session?.role === "patient") {
          role = session.role;
        }
      } catch {
        role = null;
      }

      if (!controller.signal.aborted) {
        setCheckedStatus(role ? "ready" : "guest");
        onAccountRoleChange?.(role);
      }
    }

    checkSession();
    return () => controller.abort();
  }, [sessionStatus, onAccountRoleChange]);

  async function handleLogout() {
    setLogoutError("");
    setIsSigningOut(true);

    try {
      const response = await fetch(logoutEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });

      if (response.status !== 204) {
        throw new Error("Logout request failed");
      }

      window.location.replace("/");
    } catch {
      setLogoutError("Η αποσύνδεση απέτυχε. Δοκίμασε ξανά.");
      setIsSigningOut(false);
    }
  }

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
          {status === "ready" ? (
            <button
              type="button"
              className="button button-primary button-small"
              onClick={handleLogout}
              disabled={isSigningOut}
            >
              {isSigningOut ? "Γίνεται αποσύνδεση…" : "Αποσύνδεση"}
            </button>
          ) : status === "loading" ? null : (
            <>
              <a className="button button-quiet" href="/login">
                Σύνδεση
              </a>
              <a className="button button-primary button-small" href="/register">
                Εγγραφή
              </a>
            </>
          )}

          {logoutError && <p role="alert">{logoutError}</p>}
        </div>
      </div>
    </header>
  );
}
