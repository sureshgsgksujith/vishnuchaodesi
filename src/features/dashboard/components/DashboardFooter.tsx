import { Link } from "react-router-dom";
import "../../home/styles/homeFooter.css";
import {
  dashboardFooterCountries,
  dashboardHelpLinks,
  dashboardTopCategories,
  dashboardTrendingCategories,
} from "../config/dashboardData";

type DashboardFooterProps = {
  /** Unused: the bottom bar is rendered once in AppRouter, and its Menu tab opens the header's menu. */
  onOpenMobileMenu?: () => void;
  /** Kept for compatibility with legacy pages; the duplicate support widget is intentionally removed. */
  onOpenSupport?: () => void;
};

export default function DashboardFooter(_props: DashboardFooterProps) {
  return (
    <>
      <section className="wed-hom-footer">
        <div className="container">
          <div className="row foot-supp">
            <h2>
              <span>Free support:</span> +1 248 430 4014 &nbsp;&nbsp;|&nbsp;&nbsp;
              <span>Email:</span> info@chaodesi.com
            </h2>
          </div>

          <div className="row wed-foot-link">
            <div className="col-md-4 foot-tc-mar-t-o">
              <h4>Top Category</h4>
              <ul>
                {dashboardTopCategories.map((item) => (
                  <li key={item.label}>
                    <Link to={item.href}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-md-4">
              <h4>Trending Category</h4>
              <ul>
                {dashboardTrendingCategories.map((item) => (
                  <li key={item.label}>
                    <Link to={item.href}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-md-4">
              <h4>HELP &amp; SUPPORT</h4>
              <ul>
                {dashboardHelpLinks.map((item) => (
                  <li key={item.label}>
                    <Link to={item.href}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="row wed-foot-link-1">
            <div className="col-md-4">
              <h4>Get In Touch</h4>
              <p>
                Address: 39555 Orchard Hill Place, Suite 203, Novi, MI 48375.
              </p>
              <p>
                Phone: <a href="tel:+12484304014">+1 248 430 4014</a>
              </p>
              <p>
                Email: <a href="mailto:info@chaodesi.com">info@chaodesi.com</a>
              </p>
            </div>

            <div className="col-md-4 fot-app">
              <h4>DOWNLOAD OUR FREE MOBILE APPS</h4>
              <ul>
                <li>
                  <a href="#">
                    <img
                      src="/template-17/images/gstore.png"
                      alt=""
                      loading="lazy"
                    />
                  </a>
                </li>
                <li>
                  <a href="#">
                    <img
                      src="/template-17/images/astore.png"
                      alt=""
                      loading="lazy"
                    />
                  </a>
                </li>
              </ul>
            </div>

            <div className="col-md-4 fot-soc">
              <h4>SOCIAL MEDIA</h4>
              <ul>
                <li>
                  <a target="_blank" rel="noreferrer" href="https://www.linkedin.com/company/chaodesi/">
                    <img
                      src="/template-17/images/social/1.png"
                      alt=""
                      loading="lazy"
                    />
                  </a>
                </li>
                <li>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href="https://twitter.com/"
                  >
                    <img
                      src="/template-17/images/social/2.png"
                      alt=""
                      loading="lazy"
                    />
                  </a>
                </li>
                <li>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href="https://www.facebook.com/"
                  >
                    <img
                      src="/template-17/images/social/3.png"
                      alt=""
                      loading="lazy"
                    />
                  </a>
                </li>
                <li>
                  <a target="_blank" rel="noreferrer" href="https://www.youtube.com/@chaodesi860">
                    <img
                      src="/template-17/images/social/5.png"
                      alt=""
                      loading="lazy"
                    />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="row foot-count">
            <ul>
              {dashboardFooterCountries.map((item) => (
                <li key={item.label}>
                  <a target="_blank" rel="noreferrer" href={item.href}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section>
        <div className="cr">
          <div className="container">
            <div className="row">
              <p>
                Copyright © 2025{" "}
                <a
                  href="https://dev.chaodesi.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  ChaoDesi 
                </a>
                . Product of   {"   "}
                <a
                  href="https://symploreus.com"
                  target="_blank"
                  rel="noreferrer"
                >
                     Symplore INC
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

    </>
  );
}
