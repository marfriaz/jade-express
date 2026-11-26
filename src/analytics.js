// Google Analytics 4 measurement, prepared but inactive until a measurement ID is supplied.
//
// Setup: set VITE_GA4_ID=G-XXXXXXXXXX in the Vercel project's Environment Variables (see README).
// With no ID nothing is loaded and nothing is sent. The gtag script is added once, here, and nowhere else.
// Consent: set VITE_ANALYTICS_CONSENT=required to keep analytics storage denied until the site calls
// grantAnalyticsConsent() (wire that to a consent banner if one is added). Otherwise Consent Mode
// defaults to granted for analytics only; ad storage / ad personalization are always denied.
//
// No personal information is ever sent: events carry only an inquiry type, a space slug, and a page location.

const env = () => import.meta.env || {};
const id = () => env().VITE_GA4_ID || "";
let started = false;

function gtag() {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments); // gtag.js needs the arguments object, not an array
}

export function initAnalytics() {
  if (started || typeof window === "undefined") return;
  started = true;
  document.addEventListener("click", onClick, true);
  const gaId = id();
  if (!gaId) return;
  gtag("consent", "default", {
    analytics_storage: env().VITE_ANALYTICS_CONSENT === "required" ? "denied" : "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  gtag("js", new Date());
  gtag("config", gaId, { send_page_view: false }); // page views are sent per route by trackPageView
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
  document.head.appendChild(s);
}

export function grantAnalyticsConsent() {
  if (typeof window !== "undefined" && id()) gtag("consent", "update", { analytics_storage: "granted" });
}

export function track(name, params = {}) {
  if (typeof window === "undefined") return;
  if (!id()) {
    if (env().DEV) console.debug("[analytics]", name, params);
    return;
  }
  gtag("event", name, params);
}

export function trackPageView(path, title) {
  track("page_view", { page_path: path, page_location: location.origin + path, page_title: title });
}

// "visit" -> schedule a tour; "workspace" -> leasing; "events" -> rental; a bare ?space= -> space inquiry.
export function inquiryTypeFromHref(href) {
  try {
    const u = new URL(href, location.origin);
    const type = u.searchParams.get("type");
    if (type) return { inquiry_type: type, space: u.searchParams.get("space") || undefined };
    if (u.searchParams.get("space")) return { inquiry_type: "space", space: u.searchParams.get("space") };
    return { inquiry_type: "general" };
  } catch {
    return { inquiry_type: "general" };
  }
}

const placeOf = (el) =>
  el.closest(".cta-band")
    ? "closing_band"
    : el.closest(".sticky-bar, .stickybar")
      ? "sticky_bar"
      : el.closest(".page-open")
        ? "hero"
        : el.closest(".space-top")
          ? "space_intro"
          : el.closest("nav")
            ? "nav"
            : el.closest("footer")
              ? "footer"
              : "page";

// CTA clicks are interest signals. Completed inquiries are reported separately as generate_lead.
function onClick(e) {
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a) return;
  const href = a.getAttribute("href") || "";
  if (/^mailto:/i.test(href)) return track("contact_click", { method: "email", link_location: placeOf(a) });
  if (/^tel:/i.test(href)) return track("contact_click", { method: "phone", link_location: placeOf(a) });
  if (href.startsWith("/contact")) {
    const q = inquiryTypeFromHref(href);
    const tour = q.inquiry_type === "visit" || /tour|visit/i.test(a.textContent || "");
    track(tour ? "schedule_tour_click" : "inquiry_cta_click", {
      inquiry_type: tour ? "visit" : q.inquiry_type,
      space_slug: q.space,
      link_location: placeOf(a),
    });
  }
}

const INTEREST = {
  "a workspace or studio": "workspace",
  "an event or production": "events",
  "booking a visit": "visit",
  "not sure yet": "unsure",
};

// Completed inquiry. `confirmed` is true only when the form endpoint accepted the submission;
// without an endpoint the form just opens the visitor's email app, which is not a confirmed conversion.
export function trackInquiry({ interest, spaceSlug, confirmed }) {
  const inquiry_type = INTEREST[interest] || "unsure";
  const params = { inquiry_type, space_slug: spaceSlug || undefined };
  if (confirmed) {
    track("generate_lead", params);
    track(
      inquiry_type === "workspace" ? "lease_inquiry_submitted" : inquiry_type === "events" ? "rental_inquiry_submitted" : inquiry_type === "visit" ? "tour_request_submitted" : "inquiry_submitted",
      params
    );
  } else {
    track("inquiry_email_opened", params);
  }
}
