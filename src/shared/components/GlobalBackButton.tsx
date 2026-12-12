import { useLocation, useNavigate } from "react-router-dom";

/*
 * "Back" arrow shown on every customer page except Home.
 * Goes to the previous in-app page; when the page was opened directly
 * (new tab, shared link, refresh with no history) it goes to Home instead.
 *
 * - variant="header": rendered inside the customer headers (HomeHeader /
 *   UserHomeHeader) as the first item of the top bar.
 * - variant="floating" (default): rendered once by AppRouter for pages that
 *   have no customer header; CSS hides it when a header arrow is on screen.
 * Styles: shared/styles/mobile-layout.css (section "Global back button").
 */

const HIDDEN_PATHS = new Set(["/", "/home", "/index.html"]);

export default function GlobalBackButton({ variant = "floating" }: { variant?: "floating" | "header" }) {
  const location = useLocation();
  const navigate = useNavigate();

  if (HIDDEN_PATHS.has(location.pathname)) return null;

  function goBack() {
    // React Router gives the first entry of this tab's session the key "default".
    if (location.key !== "default" && window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate("/home", { replace: true });
  }

  return (
    <button
      type="button"
      className={variant === "header" ? "cd-header-back" : "cd-global-back"}
      onClick={goBack}
      aria-label="Go back"
      title="Go back"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          d="M15 5l-7 7 7 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
