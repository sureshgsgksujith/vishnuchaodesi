import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import UserHomeHeader from "../../home/ui/UserHomeHeader";
import DashboardFooter from "../../dashboard/components/DashboardFooter";
import { isCustomerAuthenticated } from "../../auth/utils/customerSession";
import {
  getMyPlanUsage,
  getPlanChangeErrorMessage,
  getPricingPlans,
  isFreeDowngradeDuringPaidPlan,
  selectPricingPlan,
  type PlanUsage,
  type PricingPlan,
} from "../api/pricingApi";
import { useCurrentCountry } from "../../../shared/hooks/useCurrentCountry";
import { formatCurrencyAmount } from "../../../shared/utils/currency";
import "./pricingDetails.css";

export default function PricingDetailsPage() {
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [usage, setUsage] = useState<PlanUsage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSelecting, setIsSelecting] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const currentCountry = useCurrentCountry();
  const isAuthenticated = isCustomerAuthenticated();
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const subscribeSource = searchParams.get("subscribe") || "";
  const isEmailSubscribeFlow = Boolean(subscribeSource);
  const pricingState = location.state as
    | {
        pendingListingDraft?: unknown;
        returnTo?: string;
      }
    | null;
  const returnTo = pricingState?.returnTo;
  const hasPendingListingDraft = Boolean(pricingState?.pendingListingDraft && returnTo);

  useEffect(() => {
    if (!isEmailSubscribeFlow || isAuthenticated) {
      return;
    }

    const returnUrl = `${location.pathname}${location.search}`;
    navigate(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, { replace: true });
  }, [isAuthenticated, isEmailSubscribeFlow, location.pathname, location.search, navigate]);

  useEffect(() => {
    let isActive = true;

    Promise.all([
      getPricingPlans(),
      isAuthenticated ? getMyPlanUsage().catch(() => null) : Promise.resolve(null),
    ])
      .then(([planItems, usageData]) => {
        if (!isActive) return;
        setPlans(planItems);
        setUsage(usageData);
      })
      .catch(() => {
        if (isActive) {
          setMessage("Unable to load pricing plans.");
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [isAuthenticated]);

  const activePlanCode = usage?.requiresPlanSelection ? undefined : usage?.plan?.code;

  const usageText = useMemo(() => {
    if (!usage) return "";
    if (usage.requiresPlanSelection || usage.isPlanExpired) {
      return usage.message || "Your plan has expired. Select a plan to continue.";
    }
    if (usage.listingRemaining < 0) {
      return `${usage.listingCount} listing(s) used. Unlimited remaining.`;
    }
    return `${usage.listingCount} listing(s) used. ${usage.listingRemaining} remaining.`;
  }, [usage]);

  async function handlePlanAction(plan: PricingPlan) {
    if (!isAuthenticated) {
      const returnUrl = `${location.pathname}${location.search}`;
      navigate(`/login?returnUrl=${encodeURIComponent(returnUrl)}&plan=${encodeURIComponent(plan.code)}`);
      return;
    }

    if (isFreeDowngradeDuringPaidPlan(plan, usage)) {
      setMessage(`Your ${usage?.plan.name} is still active. You can move to the ${plan.name} after it ends.`);
      return;
    }

    if (plan.price > 0 && activePlanCode !== plan.code) {
      navigate("/dashboard/payment", {
        state: {
          checkoutPlan: plan,
          returnTo,
          pendingListingDraft: pricingState?.pendingListingDraft,
        },
      });
      return;
    }

    const continueToPendingListing = () => {
      if (!returnTo) {
        return false;
      }

      navigate(returnTo, {
        state: {
          pendingListingDraft: pricingState?.pendingListingDraft,
          pricingConfirmed: true,
        },
      });
      return true;
    };

    if (activePlanCode !== plan.code || usage?.requiresPlanSelection || usage?.isPlanExpired || isEmailSubscribeFlow) {
      setIsSelecting(plan.code);
      setMessage("");
      try {
        const nextUsage = await selectPricingPlan(plan.code);
        setUsage(nextUsage);
        if (!nextUsage.canCreateListing) {
          setMessage("This plan has reached the listing limit. Choose a higher plan to save this listing.");
          return;
        }
        if (continueToPendingListing()) {
          return;
        }
        navigate(isEmailSubscribeFlow ? "/dashboard/all-listing" : "/dashboard/listings/start");
      } catch (error) {
        setMessage(getPlanChangeErrorMessage(error));
      } finally {
        setIsSelecting("");
      }
      return;
    }

    if (hasPendingListingDraft && usage && !usage.canCreateListing) {
      setMessage("Your current plan has reached the listing limit. Choose a higher plan to save this listing.");
      return;
    }

    if (continueToPendingListing()) {
      return;
    }

    if (usage?.canCreateListing) {
      navigate("/dashboard/listings/start");
      return;
    }

    setMessage("Your current plan has reached the listing limit. Choose a higher plan to add more listings.");
  }

  return (
    <>
      <UserHomeHeader />
      <main className="pricing-page">
        <section className="pricing-hero">
          <h1>
            Choose your <span>Pricing Plan</span>
          </h1>
          <p>Pick a plan to control listings, media, and account features dynamically.</p>
          {hasPendingListingDraft ? (
            <div className="pricing-usage">
              <strong>Plan required before saving</strong>
              <span>Select a plan to continue saving your listing.</span>
            </div>
          ) : null}
          {isEmailSubscribeFlow ? (
            <div className="pricing-usage">
              <strong>Subscription update required</strong>
              <span>Select a plan to reactivate eligible expired postings.</span>
            </div>
          ) : null}
          {usage ? (
            <div className="pricing-usage">
              <strong>{usage.requiresPlanSelection || usage.isPlanExpired ? "Plan action required" : `Current plan: ${usage.plan.name}`}</strong>
              <span>{usageText}</span>
            </div>
          ) : null}
          {message ? <div className="pricing-alert">{message}</div> : null}
        </section>

        <section className="pricing-grid" aria-label="Pricing plans">
          {isLoading ? <div className="pricing-loading">Loading plans...</div> : null}
          {plans.map((plan) => {
            const isActive = activePlanCode === plan.code;
            return (
              <article className={`pricing-card ${plan.isHighlighted ? "pricing-card-featured" : ""}`} key={plan.code}>
                <div className="pricing-card-head">
                  <h2>{plan.name}</h2>
                  <p>{plan.tagline}</p>
                </div>
                <div className="pricing-card-body">
                  <div className="pricing-price">
                    {plan.price === 0 ? "FREE" : formatCurrencyAmount(plan.price, currentCountry)}
                  </div>
                  <p>{plan.code === "FREE" ? "Single user" : plan.isHighlighted ? "Made for enterprises" : "Business plan"}</p>
                  <button
                    type="button"
                    className="pricing-action"
                    onClick={() => handlePlanAction(plan)}
                    disabled={isSelecting === plan.code}
                  >
                    {isSelecting === plan.code
                      ? "Updating..."
                      : hasPendingListingDraft
                        ? isActive
                          ? "Continue to save"
                          : "Select and save"
                        : isActive
                          ? isEmailSubscribeFlow
                            ? "Subscribe"
                            : "Add listing"
                          : "Select plan"}
                  </button>
                  {isActive ? <span className="pricing-active">Active plan</span> : null}
                  <ul>
                    {plan.features.map((feature) => (
                      <li key={feature}>
                        <i className="material-icons">check_circle</i>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </section>

        <div className="pricing-dashboard-link">
          <Link to="/dashboard/payment">View payment and plan details</Link>
        </div>
      </main>
      <DashboardFooter onOpenSupport={() => undefined} onOpenMobileMenu={() => undefined} />
    </>
  );
}
