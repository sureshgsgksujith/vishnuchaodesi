import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { OPEN_MOBILE_MENU_EVENT } from "../../../shared/components/MobileBottomNav";
import GlobalBackButton from "../../../shared/components/GlobalBackButton";
import HeaderAccountMenu from "./HeaderAccountMenu";
import { useLogoNavigationTarget } from "../../../shared/navigation/logoTarget";
import { categoryLinks, useExploreCategories } from "./exploreMenuData";
import { useHomeSelectedLocation } from "../hooks/useHomeSelectedLocation";
import HeaderSearchSuggestions from "./HeaderSearchSuggestions";
import "../styles/customerHeader.css";

export default function HomeHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const logoTarget = useLogoNavigationTarget();
  const [showExplore, setShowExplore] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [searchText, setSearchText] = useState("");
  const exploreCategories = useExploreCategories();
  const { activeCity } = useHomeSelectedLocation();
  const isServicePage = ["/local-services", "/all-services", "/all-services-detailed"]
    .some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`));
  const addActionLabel = isServicePage ? "Add Service" : "Add Business";
  const addActionHref = isServicePage ? "/dashboard/services/new" : "/dashboard/listings/start";

  // The bottom bar's "Menu" tab opens this menu (UserHomeHeader listens for the same event).
  useEffect(() => {
    const openMobileMenu = () => setShowMobileMenu(true);
    window.addEventListener(OPEN_MOBILE_MENU_EVENT, openMobileMenu);
    return () => window.removeEventListener(OPEN_MOBILE_MENU_EVENT, openMobileMenu);
  }, []);

  const closeExplore = () => setShowExplore(false);
  const closeMobileMenu = () => setShowMobileMenu(false);
  const closeAllPopups = () => {
    closeExplore();
    closeMobileMenu();
    setShowMobileSearch(false);
  };

  function submitHeaderSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const keyword = searchText.trim();
    const params = new URLSearchParams();

    if (keyword) {
      params.set("search", keyword);
    }
    if (activeCity) {
      params.set("city", activeCity);
    }

    closeAllPopups();
    navigate(`/search-results${params.toString() ? `?${params.toString()}` : ""}`);
  }

  return (
    <div className="hom-top chaodesi-customer-header">
      <div className="container">
        <div className="row">
          <div className="hom-nav db-open">
            <GlobalBackButton variant="header" />
            <Link to={logoTarget} className="top-log">
              <img
                src="/template-17/images/home/logo-white.png"
                alt=""
                loading="eager"
                className="ic-logo"
              />
            </Link>

            <div
              className={showExplore ? "menu ani" : "menu"}
              onClick={() => setShowExplore((current) => !current)}
              style={{ cursor: "pointer" }}
            >
              <h4>Explore</h4>
            </div>

            <div
              className={showExplore ? "chaodesi-pop-menu ani" : "chaodesi-pop-menu"}
              aria-hidden={!showExplore}
            >
              <div className="chaodesi-pop-inner">
                <div className="chaodesi-pop-grid">
                  <div className="chaodesi-explore-modules">
                    <ul>
                      {categoryLinks.map((item) => (
                        <li key={item.label}>
                          <Link to={item.href} onClick={closeExplore}>
                            <img src={item.icon} alt={item.label} loading="lazy" />
                            <span>{item.label}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="chaodesi-explore-categories">
                    <i className="material-icons chaodesi-explore-close" onClick={closeExplore}>close</i>
                    <h4>All Categories</h4>
                    <ul>
                      {exploreCategories.map((item) => (
                        <li key={item.label}>
                          <Link to={item.href} onClick={closeExplore}>
                            <span aria-hidden="true">&gt;</span>
                            <strong>{item.label}</strong>
                            <small>- {item.count}</small>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="chaodesi-explore-cta">
                    <ul>
                      <li>
                        A few reasons you'll love Online Business Directory
                        <span>Call us on: +01 6214 6548</span>
                      </li>
                      <li>
                        <Link to="/post-your-ads" onClick={closeExplore}>
                          <i className="material-icons">font_download</i>
                          {" "}Advertise with us
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="top-ser">
              <form name="filter_form" id="filter_form_top" className="filter_form" onSubmit={submitHeaderSearch}>
                <ul>
                  <li className="sr-sea">
                    <input
                      type="text"
                      autoComplete="off"
                      id="top-select-search"
                      placeholder="What are you looking for?"
                      value={searchText}
                      onChange={(event) => setSearchText(event.target.value)}
                    />
                    <HeaderSearchSuggestions
                      searchText={searchText}
                      city={activeCity}
                      onSelect={() => setSearchText("")}
                    />
                  </li>
                  <li className="sbtn">
                    <button type="submit" className="btn btn-success" id="top_filter_submit">
                      <i className="material-icons">&nbsp;</i>
                    </button>
                  </li>
                </ul>
              </form>
            </div>

            <div className="chaodesi-header-actions">
              {/* "Sign in" now lives in the account button (HeaderAccountMenu). */}
              <ul className="bl">
                <li>
                  <Link to={addActionHref}>{addActionLabel}</Link>
                </li>
              </ul>
            </div>

            <button
              type="button"
              className="chaodesi-mobile-search-toggle"
              onClick={() => {
                setShowMobileSearch((current) => !current);
                closeExplore();
                closeMobileMenu();
              }}
              aria-label={showMobileSearch ? "Hide search" : "Open search"}
              aria-expanded={showMobileSearch}
            >
              <i className="material-icons" aria-hidden="true">search</i>
            </button>

            <HeaderAccountMenu />

            <div className="mob-menu">
              <div className="mob-me-ic" onClick={() => setShowMobileMenu(true)} role="button" aria-label="Open menu" tabIndex={0}>
                <i className="material-icons">menu</i>
              </div>

              <div className={showMobileMenu ? "mob-me-all mobmenu-show" : "mob-me-all"}>
                <div className="mob-me-clo" onClick={closeMobileMenu} role="button" aria-label="Close menu" tabIndex={0}>
                  <i className="material-icons">close</i>
                </div>

                <form className="chaodesi-mobile-search" onSubmit={submitHeaderSearch}>
                  <input
                    type="text"
                    autoComplete="off"
                    placeholder="What are you looking for?"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                  />
                  <button type="submit" aria-label="Search">
                    <i className="material-icons">search</i>
                  </button>
                </form>

                <div className="mv-bus">
                  <h4></h4>
                  <ul>
                    <li><Link to="/login" onClick={closeAllPopups}>Sign in</Link></li>
                    <li><Link to={addActionHref} onClick={closeAllPopups}>{addActionLabel}</Link></li>
                  </ul>
                </div>

                <div className="mv-cate">
                  <h4>All Categories</h4>
                  <ul>
                    {exploreCategories.map((item) => (
                      <li key={item.label}><Link to={item.href} onClick={closeAllPopups}>{item.label}</Link></li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
        {showMobileSearch ? (
          <form className="chaodesi-mobile-global-search is-open" onSubmit={submitHeaderSearch}>
            <div className="chaodesi-mobile-global-search-field">
              <i className="material-icons" aria-hidden="true">search</i>
              <input
                type="search"
                autoComplete="off"
                autoFocus
                placeholder="Search businesses, services and classifieds"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                aria-label="Global search"
              />
              <button type="submit">Search</button>
              <HeaderSearchSuggestions
                searchText={searchText}
                city={activeCity}
                onSelect={() => setSearchText("")}
              />
            </div>
          </form>
        ) : null}
      </div>        
    </div>
  );
}
