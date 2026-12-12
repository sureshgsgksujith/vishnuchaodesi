import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

/*
 * Bottom navigation bar shown on phones and tablets (the template shows
 * `.fqui-menu` at <=992px; it is hidden on desktop). Five main tabs plus a
 * "More" tab that opens a sheet with the remaining sections.
 * Styles: shared/styles/mobile-layout.css.
 */

export const OPEN_MOBILE_MENU_EVENT = "chaodesi:open-mobile-menu";

type NavLink = { label: string; href: string; icon: string; external?: boolean; match?: string[] };

const MAIN_LINKS: NavLink[] = [
  { label: "Home", href: "/home", icon: "/template-17/images/icon/home.png", match: ["/", "/home"] },
  { label: "Search", href: "/search-results", icon: "/template-17/images/icon/search1.png", match: ["/search-results"] },
  {
    // Short label so all six tabs fit on one line on narrow phones.
    label: "Services",
    href: "/all-services",
    icon: "/template-17/images/icon/shop.png",
    match: ["/all-services", "/local-services", "/all-services-detailed"],
  },
  { label: "Classifieds", href: "/classifieds/index", icon: "/template-17/images/icon/ads.png", match: ["/classifieds"] },
];

const MORE_LINKS: NavLink[] = [
  { label: "Service Experts", href: "/template-17/service-experts/index.html", icon: "/template-17/images/icon/expert.png", external: true },
  { label: "Jobs", href: "/template-17/jobs/index.html", icon: "/template-17/jobs/images/icon/employee.png", external: true },
  { label: "Events", href: "/events", icon: "/template-17/images/icon/calendar.png" },
  { label: "Products", href: "/products", icon: "/template-17/images/icon/cart.png" },
  { label: "Coupons", href: "/coupons", icon: "/template-17/images/icon/coupons.png" },
  { label: "Blogs", href: "/blog-posts", icon: "/template-17/images/icon/blog1.png" },
  { label: "Community", href: "/community", icon: "/template-17/images/icon/11.png" },
];

function isActive(pathname: string, link: NavLink) {
  return (link.match ?? [link.href]).some((path) =>
    path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`),
  );
}

function NavItem({ link, active, onClick }: { link: NavLink; active?: boolean; onClick?: () => void }) {
  const content = (
    <>
      <img src={link.icon} alt="" />
      {link.label}
    </>
  );
  const className = active ? "act" : undefined;

  return link.external ? (
    <a href={link.href} className={className} onClick={onClick}>
      {content}
    </a>
  ) : (
    <Link to={link.href} className={className} onClick={onClick} aria-current={active ? "page" : undefined}>
      {content}
    </Link>
  );
}

export default function MobileBottomNav({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const { pathname } = useLocation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreActive = MORE_LINKS.some((link) => isActive(pathname, link));

  useEffect(() => {
    setIsMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMoreOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMoreOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isMoreOpen]);

  const openMenu = () => {
    setIsMoreOpen(false);
    if (onOpenMenu) onOpenMenu();
    else window.dispatchEvent(new Event(OPEN_MOBILE_MENU_EVENT));
  };

  return (
    <>
      <nav className="fqui-menu cd-bottom-nav" aria-label="Main">
        <ul>
          {MAIN_LINKS.map((link) => (
            <li key={link.label}>
              <NavItem link={link} active={isActive(pathname, link)} />
            </li>
          ))}
          <li>
            <button type="button" className="cd-bottom-nav-button" onClick={openMenu}>
              <span className="cd-bottom-nav-burger" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              Menu
            </button>
          </li>
          <li>
            <button
              type="button"
              className={`cd-bottom-nav-button${isMoreOpen || moreActive ? " act" : ""}`}
              onClick={() => setIsMoreOpen((open) => !open)}
              aria-expanded={isMoreOpen}
              aria-controls="cd-more-sheet"
            >
              <span className="cd-bottom-nav-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              More
            </button>
          </li>
        </ul>
      </nav>

      {isMoreOpen ? (
        <>
          <div className="cd-more-backdrop" onClick={() => setIsMoreOpen(false)} aria-hidden="true" />
          <div className="cd-more-sheet" id="cd-more-sheet" role="dialog" aria-label="More sections">
            <div className="cd-more-sheet-head">
              <strong>More</strong>
              <button type="button" onClick={() => setIsMoreOpen(false)} aria-label="Close">
                <i className="material-icons" aria-hidden="true">close</i>
              </button>
            </div>
            <ul>
              {MORE_LINKS.map((link) => (
                <li key={link.label}>
                  <NavItem link={link} active={isActive(pathname, link)} onClick={() => setIsMoreOpen(false)} />
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </>
  );
}
