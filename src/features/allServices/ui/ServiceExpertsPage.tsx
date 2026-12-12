import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CustomerHeader from "../../home/ui/CustomerHeader";
import HomeFooterSection from "../../home/ui/HomeFooterSection";
import { useHomeSelectedLocation } from "../../home/hooks/useHomeSelectedLocation";
import { getAllServiceDirectoryTree, type AllServiceCategoryOption } from "../api/allServiceDirectoryApi";
import { getPublicAllServicePostings, type PublicAllServicePosting } from "../api/allServicePostingsApi";
import "../styles/serviceExperts.css";

const PAGE_SIZE = 12;

type ServiceExpertsPageProps = {
  /** Page heading, e.g. "Explore Travel". */
  title?: string;
  eyebrow?: string;
  introduction?: string;
  /** Category used when the URL has none (a directory category name). */
  defaultCategory?: string;
};

/*
 * Live list of approved service providers (All Service postings), replacing the
 * static template pages /service-experts/* and /places/*. Filters live in the URL:
 * ?category=<directory category name>&search=&city=&page=
 */
export default function ServiceExpertsPage({
  title = "Service Experts",
  eyebrow = "Local professionals",
  introduction = "Find verified local providers by service, category and city, then contact them directly.",
  defaultCategory = "",
}: ServiceExpertsPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { activeCity } = useHomeSelectedLocation();
  const category = searchParams.get("category") ?? defaultCategory;
  const search = searchParams.get("search") || "";
  // An explicit empty ?city= means "all locations"; no parameter falls back to the city picked on the home page.
  const city = searchParams.has("city") ? searchParams.get("city") || "" : activeCity.trim();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [categories, setCategories] = useState<AllServiceCategoryOption[]>([]);
  const [items, setItems] = useState<PublicAllServicePosting[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [searchDraft, setSearchDraft] = useState(search);

  useEffect(() => setSearchDraft(search), [search]);

  useEffect(() => {
    let isActive = true;
    getAllServiceDirectoryTree()
      .then((tree) => isActive && setCategories(tree))
      .catch(() => isActive && setCategories([]));
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;
    setStatus("loading");
    getPublicAllServicePostings({ category: category || undefined, search: search || undefined, city: city || undefined, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!isActive) return;
        setItems(result.items || []);
        setTotalCount(result.totalCount || 0);
        setStatus("ready");
      })
      .catch(() => {
        if (!isActive) return;
        setItems([]);
        setTotalCount(0);
        setStatus("error");
      });
    return () => {
      isActive = false;
    };
  }, [category, city, page, search]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const categoryOptions = useMemo(() => {
    const names = categories.map((item) => item.name);
    return category && !names.includes(category) ? [category, ...names] : names;
  }, [categories, category]);

  function updateQuery(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(next)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    if (!("page" in next)) params.delete("page");
    setSearchParams(params);
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    updateQuery({ search: searchDraft.trim() || null });
  }

  return (
    <>
      <CustomerHeader />
      <main className="service-experts-page">
        <section className="service-experts-page__hero">
          <div className="service-experts-page__container">
            <span>{eyebrow}</span>
            <h1>{title}</h1>
            <p>{introduction}</p>
            <form className="service-experts-page__search" onSubmit={submitSearch} role="search">
              <i className="material-icons" aria-hidden="true">search</i>
              <input
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Search a service or business name"
                aria-label="Search service experts"
              />
              <button type="submit">Search</button>
            </form>
          </div>
        </section>

        <div className="service-experts-page__container service-experts-page__body">
          <div className="service-experts-page__filters">
            <label>
              <span>Category</span>
              <select value={category} onChange={(event) => updateQuery({ category: event.target.value })}>
                <option value="">All categories</option>
                {categoryOptions.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label>
              <span>City</span>
              <input
                key={city}
                defaultValue={city}
                placeholder="Any city"
                onBlur={(event) => event.target.value.trim() !== city && updateQuery({ city: event.target.value.trim() })}
                onKeyDown={(event) => {
                  if (event.key === "Enter") updateQuery({ city: event.currentTarget.value.trim() });
                }}
              />
            </label>
            <p className="service-experts-page__count" aria-live="polite">
              {status === "loading" ? "Loading providers…" : `${totalCount} provider${totalCount === 1 ? "" : "s"}${city ? ` in ${city}` : ""}`}
              {city ? <button type="button" onClick={() => updateQuery({ city: "" })}>Show all locations</button> : null}
            </p>
          </div>

          {status === "error" ? (
            <div className="service-experts-page__empty">Providers could not be loaded. Please try again in a moment.</div>
          ) : status === "ready" && !items.length ? (
            <div className="service-experts-page__empty">
              No providers match these filters yet.
              <Link to="/dashboard/services/new">List your service</Link>
            </div>
          ) : (
            <div className="service-experts-page__grid">
              {items.map((provider) => <ProviderCard key={provider.id} provider={provider} />)}
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="service-experts-page__pager" aria-label="Pages">
              <button type="button" disabled={page <= 1} onClick={() => updateQuery({ page: String(page - 1) })}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button type="button" disabled={page >= totalPages} onClick={() => updateQuery({ page: String(page + 1) })}>Next</button>
            </nav>
          ) : null}

          <section className="service-experts-page__cta">
            <div>
              <h2>Offer a service?</h2>
              <p>Create a provider profile and start receiving enquiries from customers near you.</p>
            </div>
            <Link to="/dashboard/services/new">List your service</Link>
          </section>
        </div>
      </main>
      <HomeFooterSection />
    </>
  );
}

function ProviderCard({ provider }: { provider: PublicAllServicePosting }) {
  const services = uniqueNames([provider.serviceName, ...(provider.selectedServices || []).map((item) => item.detailedCategoryName)]);
  const primaryService = services[0] || provider.allServiceCategoryName;
  const location = getProviderLocation(provider);

  return (
    <article className="service-experts-card">
      <div className="service-experts-card__media">
        {provider.businessImageUrl ? (
          <img src={provider.businessImageUrl} alt="" loading="lazy" />
        ) : (
          <span className="service-experts-card__initial" aria-hidden="true">{provider.businessName.trim().charAt(0).toUpperCase() || "?"}</span>
        )}
        <span className="service-experts-card__category">{provider.allServiceCategoryName}</span>
      </div>
      <div className="service-experts-card__body">
        <h3>{provider.businessName}</h3>
        {provider.tagline ? <p className="service-experts-card__tagline">{provider.tagline}</p> : null}
        <div className="service-experts-card__meta">
          {location ? <div><i className="material-icons" aria-hidden="true">location_on</i><span>{location}</span></div> : null}
          {provider.experienceYears > 0 ? <div><i className="material-icons" aria-hidden="true">schedule</i><span>{provider.experienceYears}+ years experience</span></div> : null}
        </div>
        <div className="service-experts-card__footer">
          <p><strong>{primaryService}</strong>{services.length > 1 ? <span> + {services.length - 1} more</span> : null}</p>
          <Link to={`/local-service-details/${provider.id}?service=${encodeURIComponent(primaryService)}`}>View details</Link>
        </div>
      </div>
    </article>
  );
}

function getProviderLocation(provider: PublicAllServicePosting) {
  const primary = provider.serviceLocations?.find((item) => item.isPrimary) || provider.serviceLocations?.[0];
  const cityState = [primary?.city, primary?.state].filter(Boolean).join(", ");
  return cityState || provider.primaryServiceLocation || "";
}

function uniqueNames(values: Array<string | null | undefined>) {
  const seen = new Set<string>();
  return values
    .map((value) => (value || "").trim())
    .filter((value) => {
      const key = value.toLowerCase();
      if (!value || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
