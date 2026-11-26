import { useEffect, useLayoutEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import site from "../data/site.js";
import PrivacyPolicy from "./PrivacyPolicy.jsx";
import { seoFor, applySeo } from "../seo.js";
import { trackPageView } from "../analytics.js";

const links = [
  { to: "/workspaces", label: "Workspaces" },
  { to: "/events", label: "Events & Productions" },
  { to: "/spaces", label: "Spaces" },
  { to: "/gallery", label: "Gallery" },
];

export default function Layout() {
  const [policyOpen, setPolicyOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    setOpen(false);
    // After a keyboard navigation the clicked nav link keeps focus (and its focus ring) on the new page;
    // let go of it so only the active-page underline remains. Tab still continues from the same spot.
    const a = document.activeElement;
    if (a && a.closest && a.closest(".nav, .mobile-nav")) a.blur();
  }, [pathname]);

  // Page title, description and share preview for the current page (not visible on the page).
  useEffect(() => {
    const seo = seoFor(pathname);
    applySeo(seo);
    trackPageView(pathname, seo.title);
  }, [pathname]);

  // On every page change, jump straight to the top (or to the #section). The site's CSS uses smooth
  // scrolling, and on phones (iOS Safari especially) a smooth scroll gets cut short when the new
  // page's images load in, leaving the visitor stuck partway down. So switch smooth scrolling off
  // for this one jump; setting it directly works even where behavior: "instant" isn't supported.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    const el = hash ? document.getElementById(hash.slice(1)) : null;
    if (el) el.scrollIntoView();
    else window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  }, [pathname, hash]);

  return (
    <>
      <header className="header">
        <div className="container header__inner">
          <Link
            to="/"
            className="logo"
            onClick={() => {
              // Already on the home page: the route doesn't change, so scroll up ourselves.
              setOpen(false);
              if (pathname === "/") window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            {site.name}
          </Link>
          <nav className="nav" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to}>
                {l.label}
              </NavLink>
            ))}
            <Link to="/contact" className="btn btn--primary btn--sm">
              inquire
            </Link>
          </nav>
          <button
            type="button"
            className="menu-btn"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to}>
                {l.label}
              </NavLink>
            ))}
            <Link to="/contact" className="btn btn--primary">
              inquire
            </Link>
          </nav>
        )}
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer__inner">
          <span className="footer__logo">{site.name}</span>
          <div className="footer__links">
            {site.instagram && (
              <a href={site.instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>
            )}
            {site.address && (
              <a href={site.mapUrl} target="_blank" rel="noreferrer">
                {site.address}
              </a>
            )}
            {site.phone && <a href={`tel:${site.phone}`}>{site.phone}</a>}
            {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
            <button type="button" className="footer__policy" onClick={() => setPolicyOpen(true)}>
              privacy policy
            </button>
          </div>
        </div>
      </footer>
      {/* mounted only when opened, so the policy text is not repeated in every page's HTML */}
      {policyOpen && <PrivacyPolicy open={policyOpen} onClose={() => setPolicyOpen(false)} />}
    </>
  );
}
