import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { isKnownCityName } from "../../shared/api/locationMastersApi";
import { customerTemplateRoutes } from "./customerTemplateRoutes";
import { legacyTemplateRedirects } from "./legacyTemplateRedirects";
import MobileBottomNav from "../../shared/components/MobileBottomNav";
import GlobalBackButton from "../../shared/components/GlobalBackButton";
import {
  clearCustomerSession,
  isCustomerAuthenticated,
} from "../../features/auth/utils/customerSession";

const HomePage = lazy(() => import("../../features/home/ui/HomePage"));
const LoginPage = lazy(() => import("../../features/auth/ui/LoginPage"));
const StaticTemplatePage = lazy(
  () => import("../../features/template/ui/StaticTemplatePage"),
);
const DashboardPage = lazy(
  () => import("../../features/dashboard/ui/DashboardPage"),
);
const PaymentPage = lazy(
  () => import("../../features/dashboard/ui/PaymentPage"),
);
const PointHistoryPage = lazy(
  () => import("../../features/dashboard/ui/PointHistoryPage"),
);
const NotificationsPage = lazy(
  () => import("../../features/dashboard/ui/NotificationsPage"),
);
const EnquiryPage = lazy(
  () => import("../../features/dashboard/ui/EnquiryPage"),
);
const MyServiceBookingsPage = lazy(
  () => import("../../features/dashboard/ui/MyServiceBookingsPage"),
);
const UrbanServicesBookingsPage = lazy(
  () => import("../../features/servicesMarketplace/ui/UrbanServicesBookingsPage"),
);
const AstrologyRequestsPage = lazy(
  () => import("../../features/dashboard/ui/AstrologyRequestsPage"),
);
const SettingsPage = lazy(
  () => import("../../features/dashboard/ui/SettingsPage"),
);
const InvoicePage = lazy(
  () => import("../../features/dashboard/ui/InvoicePage"),
);
const EventsPage = lazy(() => import("../../features/dashboard/ui/EventsPage"));
const BlogPostsPage = lazy(
  () => import("../../features/dashboard/ui/BlogPostsPage"),
);
const CouponsPage = lazy(
  () => import("../../features/dashboard/ui/CouponsPage"),
);
const MyProfileEditPage = lazy(
  () => import("../../features/dashboard/ui/MyProfileEditPage"),
);
const AllListingsPage = lazy(
  () => import("../../features/dashboard/ui/AllListingsPage"),
);
const ListingFormPage = lazy(
  () => import("../../features/dashboard/ui/ListingFormPage"),
);
const ListingPreviewPage = lazy(
  () => import("../../features/dashboard/ui/ListingPreviewPage"),
);
const ListingStartPage = lazy(
  () => import("../../features/dashboard/ui/ListingStartPage"),
);
const ServicePartnerPostingPage = lazy(
  () => import("../../features/dashboard/ui/ServicePartnerPostingPage"),
);
const ArtistTourPostPage = lazy(
  () => import("../../features/artistTours/ui/ArtistTourPostPage"),
);
const ArtistTourDetailPage = lazy(
  () => import("../../features/artistTours/ui/ArtistTourDetailPage"),
);
const ServiceExpertLeadsPage = lazy(
  () => import("../../features/dashboard/ui/ServiceExpertLeadsPage"),
);
const PricingDetailsPage = lazy(
  () => import("../../features/pricing/ui/PricingDetailsPage"),
);
const AllListingPage = lazy(
  () => import("../../features/listing/ui/AllListingPage"),
);
const ListingDetailPage = lazy(
  () => import("../../features/listing/ui/ListingDetailPage"),
);
const EventCheckoutPage = lazy(
  () => import("../../features/listing/ui/EventCheckoutPage"),
);
const EventDetailPage = lazy(
  () => import("../../features/listing/ui/EventDetailPage"),
);
const LocalServicesPage = lazy(
  () => import("../../features/localServices/ui/LocalServicesPage"),
);
const AllServicesPage = lazy(
  () => import("../../features/allServices/ui/AllServicesPage"),
);
const AllServicesDetailedPage = lazy(
  () => import("../../features/allServices/ui/AllServicesDetailedPage"),
);
const AllServiceProviderDetailsPage = lazy(
  () => import("../../features/allServices/ui/AllServiceProviderDetailsPage"),
);
const ChaoTvPage = lazy(() => import("../../features/chaoTv/ChaoTvPage"));
const PublicBlogPostsPage = lazy(() =>
  import("../../features/blog/ui/BlogPages").then((module) => ({
    default: module.PublicBlogPostsPage,
  })),
);
const PublicBlogDetailPage = lazy(() =>
  import("../../features/blog/ui/BlogPages").then((module) => ({
    default: module.PublicBlogDetailPage,
  })),
);
const PublicCouponsPage = lazy(
  () => import("../../features/coupons/ui/PublicCouponsPage"),
);
const GlobalSearchPage = lazy(
  () => import("../../features/search/ui/GlobalSearchPage"),
);
const SupportPage = lazy(() => import("../../features/support/ui/SupportPage"));
const ServiceExpertsPage = lazy(() => import("../../features/allServices/ui/ServiceExpertsPage"));

// Live pages that replace the old static template pages at the same URLs (menus and
// template links keep working). Kept here so excludedStaticRoutes can list them too.
const productCategories = ["electronics-appliances", "furniture-home-decor", "fashion-lifestyle", "books-sports-hobbies"] as const;
const convertedStaticRoutes: { path: string; element: ReactNode }[] = [
  { path: "/jobs/index", element: <AllListingPage lockedCategory="jobs" pageTitle="Jobs" /> },
  { path: "/jobs/all-jobs", element: <AllListingPage lockedCategory="jobs" pageTitle="Jobs" /> },
  { path: "/jobs/job-details", element: <Navigate to="/jobs/index" replace /> },
  { path: "/events", element: <AllListingPage lockedCategory="events-tickets" pageTitle="Events & Tickets" /> },
  { path: "/products", element: <AllListingPage allowedCategories={[...productCategories]} /> },
  { path: "/product-details", element: <Navigate to="/products" replace /> },
  { path: "/service-experts/index", element: <ServiceExpertsPage /> },
  { path: "/service-experts/all-experts", element: <ServiceExpertsPage /> },
  { path: "/service-experts/service-experts-profile", element: <Navigate to="/service-experts/index" replace /> },
  { path: "/service-experts/service-confirmation", element: <Navigate to="/service-experts/index" replace /> },
  {
    path: "/places/index",
    element: (
      <ServiceExpertsPage
        title="Explore Travel"
        eyebrow="Travel & Accommodation"
        introduction="Travel agents, flights and tours, lodging, vacation rentals and local transport from providers near you."
        defaultCategory="Travel & Accommodation"
      />
    ),
  },
  { path: "/places/details", element: <Navigate to="/places/index" replace /> },
  { path: "/faq", element: <SupportPage kind="faq" /> },
  { path: "/how-to", element: <SupportPage kind="how-to" /> },
  { path: "/feedback", element: <SupportPage kind="feedback" /> },
];
const CommunityHomePage = lazy(
  () => import("../../features/community/ui/CommunityHomePage"),
);
const GroupDetailPage = lazy(
  () => import("../../features/community/ui/GroupDetailPage"),
);
const InvitationBuilderPage = lazy(
  () => import("../../features/community/ui/InvitationBuilderPage"),
);
const InvitationManagePage = lazy(
  () => import("../../features/community/ui/InvitationManagePage"),
);
const PublicInvitationPage = lazy(
  () => import("../../features/community/ui/PublicInvitationPage"),
);
const CommunityFeatureGuard = lazy(
  () => import("../../features/community/ui/CommunityFeatureGuard"),
);
const CommunityPortalPage = lazy(
  () => import("../../features/community/ui/CommunityPortalPage"),
);
const GiftRegistryDetailPage = lazy(
  () => import("../../features/community/ui/GiftRegistryDetailPage"),
);
const FriendProfilePage = lazy(
  () => import("../../features/community/ui/FriendProfilePage"),
);
const AstrologyPage = lazy(
  () => import("../../features/astrology/ui/AstrologyPage"),
);
const ClassifiedsHomePage = lazy(() =>
  import("../../features/classifieds/ui/ClassifiedPages").then((module) => ({
    default: module.ClassifiedsHomePage,
  })),
);
const ClassifiedAdsAllPage = lazy(() =>
  import("../../features/classifieds/ui/ClassifiedPages").then((module) => ({
    default: module.ClassifiedAdsAllPage,
  })),
);
const ServicesMarketplacePlaceholderPage = lazy(
  () => import("../../features/servicesMarketplace/ui/ServicesMarketplacePlaceholderPage"),
);
const ClassifiedAdDetailsPage = lazy(() =>
  import("../../features/classifieds/ui/ClassifiedPages").then((module) => ({
    default: module.ClassifiedAdDetailsPage,
  })),
);

function RouteSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
      {children}
    </Suspense>
  );
}

function ScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location.pathname, location.search]);

  return null;
}

function CustomerLinkBridge() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      const anchor =
        target instanceof Element
          ? target.closest<HTMLAnchorElement>("a[href]")
          : null;

      if (!anchor || anchor.hasAttribute("download")) {
        return;
      }

      const rawHref = anchor.getAttribute("href")?.trim() || "";

      if (!rawHref || rawHref === "#" || rawHref === "#!") {
        event.preventDefault();
        return;
      }

      if (rawHref.startsWith("#") && !rawHref.startsWith("#/")) {
        event.preventDefault();
        navigate({ hash: rawHref });
        return;
      }

      if (/^(?:mailto:|tel:|sms:|javascript:|data:)/i.test(rawHref)) {
        return;
      }

      const destination = new URL(rawHref, window.location.origin);

      if (
        destination.origin !== window.location.origin ||
        destination.pathname.startsWith("/template-17/")
      ) {
        return;
      }

      const route = `${destination.pathname}${destination.search}${destination.hash}`;
      const targetName = anchor.getAttribute("target")?.toLowerCase();

      event.preventDefault();

      if (targetName === "_blank") {
        window.open(
          `${window.location.origin}${route}`,
          "_blank",
          "noopener,noreferrer",
        );
        return;
      }

      navigate(route);
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [navigate]);

  return null;
}

function ProtectedCustomerRoute({ children }: { children: ReactNode }) {
  const location = useLocation();

  if (isCustomerAuthenticated()) {
    return <RouteSuspense>{children}</RouteSuspense>;
  }

  clearCustomerSession();
  const returnUrl = `${location.pathname}${location.search}${location.hash}`;
  const searchParams = new URLSearchParams({ returnUrl });

  return <Navigate to={`/login?${searchParams.toString()}`} replace />;
}

function CityServicesRoute() {
  const { citySlug } = useParams<{ citySlug: string }>();
  const cityName = (citySlug || "")
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  // "/:citySlug" matches every one-segment URL, so only real cities get the city page;
  // anything else (a mistyped URL) gets the 404 page. If the lookup itself fails, show the city page.
  const [cityCheck, setCityCheck] = useState<{ name: string; known: boolean }>();

  useEffect(() => {
    let active = true;
    isKnownCityName(cityName)
      .catch(() => true)
      .then((known) => {
        if (active) setCityCheck({ name: cityName, known });
      });
    return () => {
      active = false;
    };
  }, [cityName]);

  if (cityCheck?.name !== cityName) return null;
  if (!cityCheck.known) return <NotFoundPage />;
  return <ServicesMarketplacePlaceholderPage surface="customer" cityName={cityName} />;
}

function NotFoundPage() {
  return <StaticTemplatePage src="/template-17/404.html" title="404" />;
}

function RegisterRedirect() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  searchParams.set("login", "register");

  return <Navigate to={`/login?${searchParams.toString()}`} replace />;
}

function PostYourAdsRoute() {
  return isCustomerAuthenticated() ? (
    <Navigate to="/dashboard/listings/start" replace />
  ) : (
    <Navigate to="/login?returnUrl=/dashboard/listings/start" replace />
  );
}

export function AppRouter() {
  const excludedStaticRoutes = [
    ...convertedStaticRoutes.map((route) => route.path),
    "/",
    "/home",
    "/login",
    "/register",
    "/forgot-password",
    "/user-info",
    "/dashboard",
    "/dashboard/payment",
    "/dashboard/plan-change",
    "/dashboard/point-history",
    "/dashboard/notifications",
    "/dashboard/services-marketplace",
    "/hyderabad",
    "/community",
    "/search-results",
    "/provider/services",
    "/dashboard/followings",
    "/dashboard/review",
    "/dashboard/enquiry",
    "/dashboard/ad-posts",
    "/dashboard/products",
    "/dashboard/my-service-bookings",
    "/dashboard/astrology-requests",
    "/dashboard/setting",
    "/dashboard/user-applied-jobs",
    "/dashboard/events",
    "/dashboard/invoice",
    "/dashboard/jobs",
    "/dashboard/blog-posts",
    "/dashboard/coupons",
    "/dashboard/my-profile",
    "/dashboard/my-profile-edit",
    "/dashboard/all-listing",
    "/dashboard/listings/new",
    "/dashboard/listings/start",
    "/dashboard/services/new",
    "/create-service-expert-profile",
    "/create-job-seeker-profile",
    "/dashboard/service-expert",
    "/dashboard/listings/:listingId/edit",
    "/dashboard/listings/:listingId/preview",
    "/dashboard/classifieds/step-1",
    "/dashboard/classifieds/step-2",
    "/dashboard/classifieds/step-3",
    "/dashboard/classifieds/step-4",
    "/dashboard/classifieds/step-5",
    "/dashboard/classifieds/:listingId/edit",
    "/dashboard/classifieds/:listingId/edit/step-1",
    "/dashboard/classifieds/:listingId/edit/step-2",
    "/dashboard/classifieds/:listingId/edit/step-3",
    "/dashboard/classifieds/:listingId/edit/step-4",
    "/dashboard/classifieds/:listingId/edit/step-5",
    "/add-classified-start",
    "/add-classified-step-1",
    "/add-classified-step-2",
    "/add-classified-step-3",
    "/classifieds/index",
    "/classifieds/ads-all",
    "/classifieds/ads-details",
    "/all-category",
    "/all-services",
    "/all-services.html",
    "/all-services-detailed",
    "/all-services-detailed.html",
    "/astrology",
    "/astrology/astrologers",
    "/astrology/astrologers/:providerSlug",
    "/:citySlug/astrologers/:providerSlug",
    "/astrology/talk-to-astrologer",
    "/astrology/astrology-reports",
    "/astrology/ask-a-question",
    "/astrologers",
    "/astrologers/:providerSlug",
    "/1-year-professional-career-report",
    "/1-year-wealth-report",
    "/love-report",
    "/marriage-matching-report",
    "/vedic-name-correction-report",
    "/talk-to-astrologer",
    "/astrology-reports",
    "/ask-a-question",
    "/local-service-details",
    "/local-service-details.html",
    "/local-services",
    "/local-services.html",
    "/all-listing",
    "/real-estate-listings",
    "/chao-tv",
    "/blog-posts",
    "/blog-details",
    "/blog/:slug",
    "/coupons",
    "/listing-details",
    "/listing/:listingId",
    "/event-details",
    "/event-checkout",
    "/pricing-details",
    "/post-your-ads",
    "/about",
    "/contact-us",
    "/terms-of-use",
    "/privacy-policy",
    "/advertise-with-us",
    "/copyright-policy",
  ];

  return (
    <>
    <RouteSuspense>
      <ScrollToTop />
      <CustomerLinkBridge />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="/home" element={<HomePage />} />
        <Route
          path="/dashboard/services-marketplace"
          element={<ServicesMarketplacePlaceholderPage surface="customer" />}
        />
        <Route
          path="/dashboard/urban-services-bookings"
          element={
            <ProtectedCustomerRoute>
              <UrbanServicesBookingsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route path="/:citySlug" element={<CityServicesRoute />} />
        <Route
          path="/provider/services"
          element={
            <ProtectedCustomerRoute>
              <ServicesMarketplacePlaceholderPage surface="provider" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community"
          element={
            <ProtectedCustomerRoute>
              <CommunityHomePage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community/:section"
          element={
            <ProtectedCustomerRoute>
              <CommunityPortalPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community/gifts/:registryId"
          element={
            <ProtectedCustomerRoute>
              <CommunityFeatureGuard feature="Gifts">
                <GiftRegistryDetailPage />
              </CommunityFeatureGuard>
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community/friends/:id"
          element={
            <ProtectedCustomerRoute>
              <FriendProfilePage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community/groups/:slug"
          element={
            <ProtectedCustomerRoute>
              <CommunityFeatureGuard feature="Groups">
                <GroupDetailPage />
              </CommunityFeatureGuard>
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community/invitations/new"
          element={
            <ProtectedCustomerRoute>
              <CommunityFeatureGuard feature="Invitations">
                <InvitationBuilderPage />
              </CommunityFeatureGuard>
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community/invitations/manage/:id"
          element={
            <ProtectedCustomerRoute>
              <CommunityFeatureGuard feature="Invitations">
                <InvitationManagePage />
              </CommunityFeatureGuard>
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community/invitations/edit/:id"
          element={
            <ProtectedCustomerRoute>
              <CommunityFeatureGuard feature="Invitations">
                <InvitationBuilderPage />
              </CommunityFeatureGuard>
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/community/invitations/guest/:guestToken"
          element={<PublicInvitationPage />}
        />
        <Route
          path="/community/invitations/:token"
          element={<PublicInvitationPage />}
        />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterRedirect />} />
        <Route
          path="/forgot-password"
          element={<Navigate to="/login?login=forgot" replace />}
        />

        <Route
          path="/user-info"
          element={
            <ProtectedCustomerRoute>
              <Navigate to="/dashboard/my-profile" replace />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedCustomerRoute>
              <DashboardPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/payment"
          element={
            <ProtectedCustomerRoute>
              <PaymentPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/plan-change"
          element={<Navigate to="/pricing-details" replace />}
        />
        <Route
          path="/dashboard/point-history"
          element={
            <ProtectedCustomerRoute>
              <PointHistoryPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/notifications"
          element={
            <ProtectedCustomerRoute>
              <NotificationsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/followings"
          element={<Navigate to="/dashboard" replace />}
        />
        <Route
          path="/dashboard/review"
          element={<Navigate to="/dashboard" replace />}
        />
        <Route
          path="/dashboard/enquiry"
          element={
            <ProtectedCustomerRoute>
              <EnquiryPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/ad-posts"
          element={
            <ProtectedCustomerRoute>
              <AllListingsPage
                defaultModule="classified"
                lockedModule
                title="Ads Posts"
              />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/products"
          element={
            <ProtectedCustomerRoute>
              <AllListingsPage
                defaultModule="products"
                lockedModule
                title="Product Details"
              />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/my-service-bookings"
          element={
            <ProtectedCustomerRoute>
              <MyServiceBookingsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/astrology-requests"
          element={
            <ProtectedCustomerRoute>
              <AstrologyRequestsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/setting"
          element={
            <ProtectedCustomerRoute>
              <SettingsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/user-applied-jobs"
          element={<Navigate to="/dashboard" replace />}
        />
        <Route
          path="/dashboard/events"
          element={
            <ProtectedCustomerRoute>
              <EventsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/invoice"
          element={
            <ProtectedCustomerRoute>
              <InvoicePage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/jobs"
          element={
            <ProtectedCustomerRoute>
              <AllListingsPage defaultModule="jobs" lockedModule title="Jobs" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/blog-posts"
          element={
            <ProtectedCustomerRoute>
              <BlogPostsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/coupons"
          element={
            <ProtectedCustomerRoute>
              <CouponsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/my-profile"
          element={
            <ProtectedCustomerRoute>
              <MyProfileEditPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/my-profile-edit"
          element={
            <ProtectedCustomerRoute>
              <MyProfileEditPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/all-listing"
          element={
            <ProtectedCustomerRoute>
              <AllListingsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/listings/start"
          element={
            <ProtectedCustomerRoute>
              <ListingStartPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/listings/new"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/services/new"
          element={
            <ProtectedCustomerRoute>
              <ServicePartnerPostingPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/create-service-expert-profile"
          element={
            <ProtectedCustomerRoute>
              <ServicePartnerPostingPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/create-job-seeker-profile"
          element={<Navigate to="/dashboard" replace />}
        />
        <Route
          path="/dashboard/service-expert"
          element={
            <ProtectedCustomerRoute>
              <ServiceExpertLeadsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/listings/:listingId/edit"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/listings/:listingId/preview"
          element={
            <ProtectedCustomerRoute>
              <ListingPreviewPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/step-1"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/step-2"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/step-3"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/step-4"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/step-5"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/:listingId/edit"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/:listingId/edit/step-1"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/:listingId/edit/step-2"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/:listingId/edit/step-3"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/:listingId/edit/step-4"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/dashboard/classifieds/:listingId/edit/step-5"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/add-classified-start"
          element={
            <ProtectedCustomerRoute>
              <ListingStartPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/add-classified-step-1"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/add-classified-step-2"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/add-classified-step-3"
          element={
            <ProtectedCustomerRoute>
              <ListingFormPage mode="classified" />
            </ProtectedCustomerRoute>
          }
        />
        <Route path="/classifieds/index" element={<ClassifiedsHomePage />} />
        <Route path="/classifieds/ads-all" element={<ClassifiedAdsAllPage />} />
        <Route
          path="/classifieds/ads-details"
          element={<ClassifiedAdDetailsPage />}
        />
        <Route
          path="/all-category"
          element={<Navigate to="/local-services" replace />}
        />
        <Route path="/local-services" element={<LocalServicesPage />} />
        <Route
          path="/local-services.html"
          element={<Navigate to="/local-services" replace />}
        />
        <Route path="/all-services" element={<AllServicesPage />} />
        <Route
          path="/all-services.html"
          element={<Navigate to="/all-services" replace />}
        />
        <Route path="/blog-posts" element={<PublicBlogPostsPage />} />
        <Route path="/blog/:slug" element={<PublicBlogDetailPage />} />
        <Route
          path="/blog-details"
          element={<Navigate to="/blog-posts" replace />}
        />
        <Route path="/coupons" element={<PublicCouponsPage />} />
        <Route
          path="/all-services-detailed"
          element={
            <ProtectedCustomerRoute>
              <AllServicesDetailedPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/all-services-detailed.html"
          element={
            <ProtectedCustomerRoute>
              <AllServicesDetailedPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route path="/astrology" element={<AstrologyPage />} />
        <Route
          path="/astrology/astrologers"
          element={<AstrologyPage mode="astrologers" />}
        />
        <Route
          path="/astrology/astrologers/:providerSlug"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="provider-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/:citySlug/astrologers/:providerSlug"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="provider-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/astrology/talk-to-astrologer"
          element={<AstrologyPage mode="talk" />}
        />
        <Route
          path="/astrology/astrology-reports"
          element={<AstrologyPage mode="reports" />}
        />
        <Route
          path="/astrology/ask-a-question"
          element={<AstrologyPage mode="ask" />}
        />
        <Route
          path="/astrology/:reportSlug"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="report-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/astrologers"
          element={<AstrologyPage mode="astrologers" />}
        />
        <Route
          path="/astrologers/:providerSlug"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="provider-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/talk-to-astrologer"
          element={<AstrologyPage mode="talk" />}
        />
        <Route
          path="/astrology-reports"
          element={<AstrologyPage mode="reports" />}
        />
        <Route path="/ask-a-question" element={<AstrologyPage mode="ask" />} />
        <Route
          path="/1-year-professional-career-report"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="report-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/1-year-wealth-report"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="report-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/love-report"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="report-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/marriage-matching-report"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="report-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/vedic-name-correction-report"
          element={
            <ProtectedCustomerRoute>
              <AstrologyPage mode="report-detail" />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/local-service-details/:postingId"
          element={
            <ProtectedCustomerRoute>
              <AllServiceProviderDetailsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/local-service-details"
          element={
            <ProtectedCustomerRoute>
              <AllServiceProviderDetailsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/local-service-details.html"
          element={
            <ProtectedCustomerRoute>
              <AllServiceProviderDetailsPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route path="/all-listing" element={<AllListingPage />} />
        <Route path="/search-results" element={<GlobalSearchPage />} />
        <Route path="/about" element={<SupportPage kind="about" />} />
        <Route path="/contact-us" element={<SupportPage kind="contact" />} />
        <Route path="/terms-of-use" element={<SupportPage kind="terms" />} />
        <Route
          path="/privacy-policy"
          element={<SupportPage kind="privacy" />}
        />
        <Route
          path="/advertise-with-us"
          element={<SupportPage kind="advertise" />}
        />
        <Route
          path="/copyright-policy"
          element={<SupportPage kind="copyright" />}
        />
        <Route
          path="/real-estate-listings"
          element={
            <AllListingPage
              lockedCategory="real-estate"
              includeAllCountries
              pageTitle="Real Estate"
            />
          }
        />
        <Route path="/chao-tv" element={<ChaoTvPage />} />
        <Route
          path="/dashboard/artist-tours/new"
          element={
            <ProtectedCustomerRoute>
              <ArtistTourPostPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route path="/artist-tours/:tourId" element={<ArtistTourDetailPage />} />
        {convertedStaticRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
        <Route path="/listing-details" element={<ListingDetailPage />} />
        <Route path="/listing/:listingId" element={<ListingDetailPage />} />
        <Route path="/event-details" element={<EventDetailPage />} />
        <Route
          path="/event-checkout"
          element={
            <ProtectedCustomerRoute>
              <EventCheckoutPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route path="/pricing-details" element={<PricingDetailsPage />} />
        <Route path="/post-your-ads" element={<PostYourAdsRoute />} />

        {customerTemplateRoutes
          .filter((route) => !excludedStaticRoutes.includes(route.path))
          .map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                legacyTemplateRedirects[route.path] ? (
                  <Navigate to={legacyTemplateRedirects[route.path]} replace />
                ) : (
                  <NotFoundPage />
                )
              }
            />
          ))}

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </RouteSuspense>
    {/* One bottom bar for every screen (shown at <=992px by mobile-layout.css),
        outside the Suspense so it stays put while a lazy page loads. */}
    <MobileBottomNav />
    {/* Back arrow on every page except Home (see GlobalBackButton.tsx). */}
    <GlobalBackButton />
    </>
  );
}
