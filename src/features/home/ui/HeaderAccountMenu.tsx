import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { clearCustomerSession, isCustomerAuthenticated } from "../../auth/utils/customerSession";
import { getStoredDashboardIdentity } from "../../dashboard/utils/profileStorage";

/*
 * Account button at the right end of the customer header, on every screen
 * size (HomeHeader and UserHomeHeader both render it).
 * - Signed in: round profile photo (default avatar if none). Tapping it opens
 *   My Profile / My Dashboard / Logout.
 * - Signed out: a login icon that goes to /login and comes back here after.
 * Styles: features/home/styles/customerHeader.css ("Header account menu").
 */

const DEFAULT_AVATAR = "/template-17/images/user/1.jpg";

export default function HeaderAccountMenu() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(isCustomerAuthenticated);
  const [identity, setIdentity] = useState(getStoredDashboardIdentity);
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Keep the photo/name and signed-in state fresh (profile edits, other tabs).
  useEffect(() => {
    const sync = () => {
      setIsAuthenticated(isCustomerAuthenticated());
      setIdentity(getStoredDashboardIdentity());
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, [location.pathname]);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutside = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("touchstart", closeOnOutside, { passive: true });
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("touchstart", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  if (!isAuthenticated) {
    const returnUrl = `${location.pathname}${location.search}`;
    const loginHref = location.pathname === "/login" ? "/login" : `/login?returnUrl=${encodeURIComponent(returnUrl)}`;

    return (
      <div className="cd-account" ref={rootRef}>
        <Link to={loginHref} className="cd-account-login" aria-label="Login" title="Login">
          <i className="material-icons" aria-hidden="true">account_circle</i>
          <span>Login</span>
        </Link>
      </div>
    );
  }

  function logout() {
    setIsOpen(false);
    clearCustomerSession();
    navigate("/home");
    window.location.reload();
  }

  const avatar = identity.profileImageUrl || DEFAULT_AVATAR;

  return (
    <div className="cd-account" ref={rootRef}>
      <button
        type="button"
        className="cd-account-avatar"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <img
          src={avatar}
          alt=""
          onError={(event) => {
            if (!event.currentTarget.src.endsWith(DEFAULT_AVATAR)) event.currentTarget.src = DEFAULT_AVATAR;
          }}
        />
      </button>

      {isOpen ? (
        <div className="cd-account-menu" role="menu">
          <div className="cd-account-head">
            <img src={avatar} alt="" />
            <div>
              <strong>{identity.fullName}</strong>
              {identity.joinDate ? <span>{identity.joinDate}</span> : null}
            </div>
          </div>
          <Link role="menuitem" to="/dashboard/my-profile">
            <i className="material-icons" aria-hidden="true">person</i>
            My Profile
          </Link>
          <Link role="menuitem" to="/dashboard">
            <i className="material-icons" aria-hidden="true">dashboard</i>
            My Dashboard
          </Link>
          <button type="button" role="menuitem" className="is-logout" onClick={logout}>
            <i className="material-icons" aria-hidden="true">exit_to_app</i>
            Logout
          </button>
        </div>
      ) : null}
    </div>
  );
}
