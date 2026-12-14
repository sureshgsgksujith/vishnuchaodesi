import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { getDefaultPhoneCountryCode } from "../../../shared/utils/defaultCountry";
import { Autocomplete, TextField as MuiTextField } from "@mui/material";
import {
  getAllServiceDirectoryTree,
  type AllServiceCategoryOption,
} from "../../allServices/api/allServiceDirectoryApi";
import { useHomeSelectedLocation } from "../../home/hooks/useHomeSelectedLocation";
import { sendOtpApi, verifyOtpApi } from "../../auth/api/authApi";
import UserHomeHeader from "../../home/ui/UserHomeHeader";
import { createAllServicePosting, validateAllServiceCoupon, type AllServicePostingLocation, type AllServicePricingPackage } from "../api/allServicePostingsApi";
import { generateListingAiImages, getListingAiImageErrorMessage, getListingAiSuggestions } from "../api/listingAiApi";
import { getAllServicePricingPlans, type AllServicePricingPlan } from "../api/allServicePricingPlansApi";
import { lookupPostalCodeLocation } from "../../../shared/api/postalCodeLookup";
import {
  getLocationCities,
  getLocationCountries,
  getLocationStates,
  type CityOption,
  type CountryOption,
  type StateOption,
} from "../../../shared/api/locationMastersApi";
import PhoneNumberInput, { getPhoneNumberValidationError } from "../../../shared/components/PhoneNumberInput";
import { startRazorpayPayment } from "../../../shared/payments/razorpayCheckout";
import PaymentProcessingOverlay from "../../../shared/components/PaymentProcessingOverlay";
import { formatCurrencyAmount, getCurrencyCodeForCountry } from "../../../shared/utils/currency";
import "../styles/serviceOnboarding.css";
import "../styles/eventBookings.css";

type LocationForm = {
  label: string;
  location: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  latitude: string;
  longitude: string;
};

type AddressSuggestion = {
  displayName: string;
  location: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  latitude: string;
  longitude: string;
};

type PostingForm = {
  providerType: string;
  businessName: string;
  tagline: string;
  businessImageName: string;
  businessImagePreview: string;
  contactName: string;
  email: string;
  phoneCode: string;
  phone: string;
  verificationMethod: "" | "sms" | "call";
  generatedPhoneOtp: string;
  phoneOtp: string;
  isPhoneVerified: boolean;
  secondaryEmail: string;
  secondaryPhone: string;
  secondaryPhoneVerificationMethod: "" | "sms" | "call";
  generatedSecondaryPhoneOtp: string;
  secondaryPhoneOtp: string;
  isSecondaryPhoneVerified: boolean;
  whatsapp: string;
  landline: string;
  serviceSearch: string;
  delivery: string;
  experience: string;
  description: string;
  yearEstablished: string;
  teamSize: string;
  openTime: string;
  closeTime: string;
  website: string;
  facebook: string;
  instagram: string;
  plan: string;
};

type ServicePackageForm = AllServicePricingPackage;

type FieldErrors = Record<string, string>;
type ServicePaymentReceipt = { provider: string; paymentToken?: string; couponCode: string; subtotalAmount: number; discountAmount: number; totalAmount: number; currency: string };

const totalSteps = 4;
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const paymentModes = ["Cash", "Credit Card", "Debit Card", "UPI / Zelle", "PayPal", "Cheque"];
type ServicePlanCard = {
  code: string;
  name: string;
  price: number;
  currency: string;
  durationDays: number;
  duration: string;
  description: string;
  features: string[];
  isHighlighted: boolean;
};

const fallbackServicePlans: ServicePlanCard[] = [
  {
    code: "SERVICE_STARTER",
    name: "Starter Visibility",
    price: 49,
    currency: "USD",
    durationDays: 30,
    duration: "30 days",
    description: "Basic paid listing with standard category placement.",
    features: ["Standard category placement", "Customer enquiry notifications"],
    isHighlighted: false,
  },
  {
    code: "SERVICE_GROWTH",
    name: "Growth Boost",
    price: 99,
    currency: "USD",
    durationDays: 60,
    duration: "60 days",
    description: "Improved placement with more visibility in service searches.",
    features: ["Improved search placement", "More service areas"],
    isHighlighted: false,
  },
  {
    code: "SERVICE_PREMIUM",
    name: "Premium Spotlight",
    price: 199,
    currency: "USD",
    durationDays: 90,
    duration: "90 days",
    description: "Priority category placement for stronger customer reach.",
    features: ["Priority placement", "Premium badge"],
    isHighlighted: true,
  },
  {
    code: "SERVICE_ELITE",
    name: "Elite Featured",
    price: 299,
    currency: "USD",
    durationDays: 120,
    duration: "120 days",
    description: "Top visibility package for featured local service promotion.",
    features: ["Featured placement", "Highest visibility package"],
    isHighlighted: false,
  },
];

function mapServicePlan(plan: AllServicePricingPlan): ServicePlanCard {
  return {
    code: plan.code,
    name: plan.name,
    price: plan.price,
    currency: plan.currency || "USD",
    durationDays: plan.durationDays,
    duration: `${plan.durationDays} days`,
    description: plan.tagline || "Service provider package.",
    features: plan.features,
    isHighlighted: plan.isHighlighted,
  };
}

const stepMeta = [
  { title: "Enter basic information", subtitle: "Tell us about your business name, location and contact details." },
  { title: "Select your service", subtitle: "Choose your primary service and map all the services you offer." },
  { title: "Complete your profile", subtitle: "Add photos, description, working hours and payment details to build trust." },
  { title: "Review and submit", subtitle: "Review your listing details and submit for verification." },
];

const professionOptions = [
  ["Service Professional", "Experts delivering personalized services at your location (e.g., Beauticians, Astrologers)."],
  ["Commercial Establishment", "Providers offering services at their business premises (e.g., Beauty Salon, Grocery Store)."],
  ["Brand Business", "Businesses building customer trust through a recognizable brand."],
  ["Channel Partner", "Professionals acting as a bridge between clients and service providers."],
];

const initialForm: PostingForm = {
  providerType: "Service Professional",
  businessName: "",
  tagline: "",
  businessImageName: "",
  businessImagePreview: "",
  contactName: "",
  email: "",
  phoneCode: getDefaultPhoneCountryCode(["+1", "+91", "+44", "+61", "+971"]),
  phone: "",
  verificationMethod: "",
  generatedPhoneOtp: "",
  phoneOtp: "",
  isPhoneVerified: false,
  secondaryEmail: "",
  secondaryPhone: "",
  secondaryPhoneVerificationMethod: "",
  generatedSecondaryPhoneOtp: "",
  secondaryPhoneOtp: "",
  isSecondaryPhoneVerified: false,
  whatsapp: "",
  landline: "",
  serviceSearch: "",
  delivery: "At customer location",
  experience: "",
  description: "",
  yearEstablished: "",
  teamSize: "",
  openTime: "09:00",
  closeTime: "18:00",
  website: "",
  facebook: "",
  instagram: "",
  plan: "",
};

const initialServicePackages: ServicePackageForm[] = [
  { serviceName: "", priceText: "", description: "" },
  { serviceName: "", priceText: "", description: "" },
  { serviceName: "", priceText: "", description: "" },
];

function blankLocation(label: string, country = ""): LocationForm {
  return {
    label,
    location: "",
    city: "",
    state: "",
    zip: "",
    country,
    latitude: "",
    longitude: "",
  };
}

function addTemplateAssets() {
  const head = document.head;
  const assets = [
    ["link", "spaw-font-source", "https://fonts.googleapis.com/css?family=Oswald:700|Source+Sans+Pro:300,400,600,700&display=swap"],
    ["link", "spaw-font-icons", "https://fonts.googleapis.com/icon?family=Material+Icons"],
    ["link", "spaw-bootstrap", "/template-17/css/bootstrap.css"],
    ["link", "spaw-theme", "/template-17/css/theme-color.css"],
    ["link", "spaw-style", "/template-17/css/style.css"],
    ["link", "spaw-fonts", "/template-17/css/fonts.css"],
    ["link", "spaw-custom", "/template-17/css/custom.css"],
  ];

  assets.forEach(([tagName, id, href]) => {
    if (document.getElementById(id)) {
      return;
    }

    const element = document.createElement(tagName);
    element.id = id;
    element.setAttribute("rel", "stylesheet");
    element.setAttribute("href", href);
    head.appendChild(element);
  });
}

function formatLocation(location: LocationForm) {
  return [location.location, location.city, location.state, location.zip, location.country]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

function formatServicePlanPrice(plan: ServicePlanCard, country?: string) {
  if (plan.price <= 0) {
    return "Free";
  }

  return formatCurrencyAmount(plan.price, country);
}

function yearsToNumber(value: string) {
  if (value.includes("10+")) return 10;
  if (value.includes("5 - 10")) return 5;
  if (value.includes("3 - 5")) return 3;
  if (value.includes("1 - 3")) return 1;
  return 0;
}

function normalizeServicePackages(packages: ServicePackageForm[]) {
  return packages
    .map((item) => ({
      serviceName: item.serviceName.trim(),
      priceText: item.priceText.trim(),
      description: item.description?.trim() || "",
    }))
    .filter((item) => item.serviceName || item.priceText || item.description);
}

function getServicePackageError(packages: ServicePackageForm[]) {
  const startedRows = packages.filter((item) => item.serviceName.trim() || item.priceText.trim() || item.description?.trim());

  if (!startedRows.length) {
    return "";
  }

  if (startedRows.some((item) => !item.serviceName.trim() || !item.priceText.trim())) {
    return "Enter both service name and price for each package row.";
  }

  if (startedRows.some((item) => /^\s*[-−]/.test(item.priceText))) {
    return "Service package prices cannot be negative.";
  }

  return "";
}

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    return response?.data?.message || "Unable to submit service posting.";
  }

  return "Unable to submit service posting.";
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function cleanPhone(value: string) {
  return value.replace(/\D/g, "");
}

function getPhoneValidationError(countryCode: string, value: string) {
  const digits = cleanPhone(value);
  if (!digits) return "Enter a phone number.";

  switch (countryCode) {
    case "+1":
      return digits.length === 10 ? "" : "US/Canada phone numbers must contain exactly 10 digits.";
    case "+91":
      return digits.length === 10 && /^[6-9]/.test(digits)
        ? ""
        : "India mobile numbers must contain 10 digits and start with 6, 7, 8, or 9.";
    case "+44":
      return digits.length >= 10 && digits.length <= 11 ? "" : "UK phone numbers must contain 10 or 11 digits.";
    case "+61":
      return digits.length === 9 ? "" : "Australia phone numbers must contain exactly 9 digits after +61.";
    case "+971":
      return digits.length === 9 ? "" : "UAE phone numbers must contain exactly 9 digits after +971.";
    default:
      return digits.length >= 7 && digits.length <= 15 ? "" : "Phone number must contain 7 to 15 digits.";
  }
}

function createDemoOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function parseServiceAreas(value: string) {
  return value
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function mergeServiceAreas(currentAreas: string[], inputValue: string) {
  const merged = [...currentAreas];

  parseServiceAreas(inputValue).forEach((area) => {
    if (!merged.some((item) => item.toLowerCase() === area.toLowerCase())) {
      merged.push(area);
    }
  });

  return merged;
}

function scrollToFirstFieldError() {
  window.setTimeout(() => {
    const firstError = document.querySelector<HTMLElement>(".spaw-field-error, .spaw-input-error");
    firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 50);
}

export default function ServicePartnerPostingPage() {
  const { currentLocation, selectedLocation } = useHomeSelectedLocation();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [primaryLocation, setPrimaryLocation] = useState(() => blankLocation("Primary location"));
  const [branches, setBranches] = useState<LocationForm[]>([]);
  const [categories, setCategories] = useState<AllServiceCategoryOption[]>([]);
  const [servicePlans, setServicePlans] = useState<ServicePlanCard[]>(fallbackServicePlans);
  const [selectedCategory, setSelectedCategory] = useState<AllServiceCategoryOption | null>(null);
  const [selectedDetailedIds, setSelectedDetailedIds] = useState<number[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [areaInput, setAreaInput] = useState("");
  const [serviceAreaCities, setServiceAreaCities] = useState<CityOption[]>([]);
  const [loadingServiceAreaCities, setLoadingServiceAreaCities] = useState(false);
  const [openDays, setOpenDays] = useState(["Mon", "Tue", "Wed", "Thu", "Fri"]);
  const [payments, setPayments] = useState(["Cash"]);
  const [servicePackages, setServicePackages] = useState<ServicePackageForm[]>(initialServicePackages);
  const [showSecondaryEmail, setShowSecondaryEmail] = useState(false);
  const [showSecondaryPhone, setShowSecondaryPhone] = useState(false);
  const [showWhatsapp, setShowWhatsapp] = useState(false);
  const [showLandline, setShowLandline] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [isEmailOtpSent, setIsEmailOtpSent] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isEmailOtpBusy, setIsEmailOtpBusy] = useState(false);
  const [emailOtpMessage, setEmailOtpMessage] = useState("");
  const [secondaryEmailOtp, setSecondaryEmailOtp] = useState("");
  const [isSecondaryEmailOtpSent, setIsSecondaryEmailOtpSent] = useState(false);
  const [isSecondaryEmailVerified, setIsSecondaryEmailVerified] = useState(false);
  const [isSecondaryEmailOtpBusy, setIsSecondaryEmailOtpBusy] = useState(false);
  const [secondaryEmailOtpMessage, setSecondaryEmailOtpMessage] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paidPlan, setPaidPlan] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentReceipt, setPaymentReceipt] = useState<ServicePaymentReceipt | null>(null);
  const [successReference, setSuccessReference] = useState("");
  const [isAiGeneratingProfile, setIsAiGeneratingProfile] = useState(false);
  const [aiProfileMessage, setAiProfileMessage] = useState("");
  const [aiProfileError, setAiProfileError] = useState("");
  const [aiImagePrompt, setAiImagePrompt] = useState("");
  const [isAiImageGenerating, setIsAiImageGenerating] = useState(false);
  const [aiImageMessage, setAiImageMessage] = useState("");
  const [aiImageError, setAiImageError] = useState("");

  const currentMeta = stepMeta[step - 1];
  const homeLocationDefaults = useMemo(() => ({
    country: selectedLocation.countryName || currentLocation.country || "",
  }), [
    currentLocation.country,
    selectedLocation.countryName,
  ]);
  const serviceAreas = useMemo(() => mergeServiceAreas(areas, areaInput), [areaInput, areas]);
  const isSelectedPlanPaid = Boolean(form.plan && paidPlan === form.plan && paymentReference);
  const progress = useMemo(() => {
    const filled = [
      form.providerType,
      form.businessName,
      formatLocation(primaryLocation),
      form.contactName,
      form.email,
      form.phone,
      selectedCategory?.name || "",
      selectedDetailedIds.length ? "services" : "",
      serviceAreas.length ? "areas" : "",
      form.description,
      isSelectedPlanPaid ? "payment" : "",
      acceptedTerms ? "terms" : "",
    ].filter(Boolean).length;

    return Math.min(100, Math.round((filled / 12) * 100));
  }, [acceptedTerms, form, isSelectedPlanPaid, primaryLocation, selectedCategory, selectedDetailedIds.length, serviceAreas.length]);

  const filteredCategories = useMemo(() => {
    // Show every category that has services (the list scrolls): capping it at 8 hid
    // Home & Business Needs, Lawyers & Immigration, Financial & Legal and Travel unless
    // the user happened to type a matching word.
    const query = form.serviceSearch.trim().toLowerCase();
    const selectable = categories.filter((category) =>
      category.subCategories.some((sub) => sub.detailedCategories.length > 0));
    if (!query) {
      return selectable;
    }

    return selectable.filter((category) => [
      category.name,
      ...category.subCategories.flatMap((sub) => [
        sub.name,
        ...sub.detailedCategories.map((detail) => detail.name),
      ]),
    ].join(" ").toLowerCase().includes(query));
  }, [categories, form.serviceSearch]);

  useEffect(() => {
    if (!selectedCategory || !selectedDetailedIds.length) return;

    const selectedNames = selectedCategory.subCategories.flatMap((subCategory) =>
      subCategory.detailedCategories
        .filter((detail) => selectedDetailedIds.includes(detail.id))
        .map((detail) => detail.name)
    );

    setServicePackages((current) => selectedNames.map((serviceName, index) => {
      const existing = current.find((item) => item.serviceName.toLowerCase() === serviceName.toLowerCase()) || current[index];
      return {
        serviceName,
        priceText: existing?.priceText || "Quote based",
        description: existing?.description || "",
      };
    }));
  }, [selectedCategory, selectedDetailedIds]);

  useEffect(() => {
    addTemplateAssets();
    document.body.classList.add("spa-biz-page");
    return () => document.body.classList.remove("spa-biz-page");
  }, []);

  useEffect(() => {
    let isActive = true;
    getAllServiceDirectoryTree()
      .then((items) => {
        if (isActive) {
          setCategories(items);
        }
      })
      .catch(() => setNotice("Unable to load service categories."));

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    getAllServicePricingPlans()
      .then((plans) => {
        const mappedPlans = plans.map(mapServicePlan);
        if (mappedPlans.length) {
          setServicePlans(mappedPlans);
        }
      })
      .catch(() => setServicePlans(fallbackServicePlans));
  }, []);

  useEffect(() => {
    if (!homeLocationDefaults.country) {
      return;
    }

    setPrimaryLocation((current) => ({
      ...current,
      country: current.country && current.country !== "United States" ? current.country : homeLocationDefaults.country,
    }));

    setBranches((current) =>
      current.map((branch) => ({
        ...branch,
        country: branch.country && branch.country !== "United States" ? branch.country : homeLocationDefaults.country,
      }))
    );
  }, [homeLocationDefaults.country]);

  useEffect(() => {
    const locations = [primaryLocation, ...branches];
    const timers = locations.map((location, index) => {
      const zip = location.zip.trim();
      if (!/^\d{5}$/.test(zip) && !/^\d{6}$/.test(zip)) {
        return null;
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => {
        lookupPostalCodeLocation(zip, location.country, controller.signal)
          .then((result) => {
            if (!result) return;
            if (index === 0) {
              setPrimaryLocation((current) => current.zip === zip ? {
                ...current,
                city: current.city || result.city,
                state: current.state || result.state,
                country: current.country || result.country,
                latitude: result.latitude || current.latitude,
                longitude: result.longitude || current.longitude,
              } : current);
            } else {
              setBranches((current) => current.map((branch, branchIndex) => branchIndex === index - 1 && branch.zip === zip ? {
                ...branch,
                city: branch.city || result.city,
                state: branch.state || result.state,
                country: branch.country || result.country,
                latitude: result.latitude || branch.latitude,
                longitude: result.longitude || branch.longitude,
              } : branch));
            }
          })
          .catch(() => undefined);
      }, 450);

      return { controller, timeoutId };
    }).filter((timer): timer is { controller: AbortController; timeoutId: number } => Boolean(timer));

    return () => timers.forEach((timer) => {
      timer.controller.abort();
      window.clearTimeout(timer.timeoutId);
    });
  }, [[primaryLocation, ...branches].map((location) => `${location.zip}:${location.country}`).join("|")]);

  useEffect(() => {
    let active = true;
    setServiceAreaCities([]);
    setAreaInput("");
    if (!primaryLocation.country || !primaryLocation.state) {
      setAreas([]);
      return () => { active = false; };
    }

    setLoadingServiceAreaCities(true);
    void (async () => {
      const countries = await getLocationCountries();
      const country = findLocationOption(countries, primaryLocation.country);
      if (!country) return [];
      const states = await getLocationStates(country.id);
      const state = findLocationOption(states, primaryLocation.state);
      return state ? getLocationCities(state.id) : [];
    })()
      .then((cities) => {
        if (!active) return;
        setServiceAreaCities(cities);
        setAreas((current) => current.filter((area) => Boolean(findLocationOption(cities, area))));
      })
      .catch(() => active && setServiceAreaCities([]))
      .finally(() => active && setLoadingServiceAreaCities(false));

    return () => { active = false; };
  }, [primaryLocation.country, primaryLocation.state]);

  function updateField<K extends keyof PostingForm>(key: K, value: PostingForm[K]) {
    if (key === "verificationMethod" && value) {
      const phoneError = getPhoneValidationError(form.phoneCode, form.phone);
      if (phoneError) {
        setFieldErrors((current) => ({ ...current, phone: phoneError }));
        setNotice("Enter a valid phone number before selecting SMS or Call.");
        return;
      }
    }

    setForm((current) => {
      const next = { ...current, [key]: value };
      if (key === "phone" || key === "phoneCode") {
        next.isPhoneVerified = false;
        next.verificationMethod = "";
        next.phoneOtp = "";
        next.generatedPhoneOtp = "";
      }
      if (key === "email") {
        setEmailOtp("");
        setIsEmailOtpSent(false);
        setIsEmailVerified(false);
        setEmailOtpMessage("");
      }
      if (key === "secondaryPhone") {
        next.secondaryPhoneVerificationMethod = "";
        next.generatedSecondaryPhoneOtp = "";
        next.secondaryPhoneOtp = "";
        next.isSecondaryPhoneVerified = false;
      }
      if (key === "secondaryPhoneVerificationMethod") {
        next.generatedSecondaryPhoneOtp = getPhoneNumberValidationError(current.secondaryPhone) ? "" : createDemoOtp();
        next.secondaryPhoneOtp = "";
        next.isSecondaryPhoneVerified = false;
      }
      if (key === "secondaryEmail") {
        setSecondaryEmailOtp("");
        setIsSecondaryEmailOtpSent(false);
        setIsSecondaryEmailVerified(false);
        setSecondaryEmailOtpMessage("");
      }

      if (key === "verificationMethod") {
        next.isPhoneVerified = false;
        next.phoneOtp = "";
        next.generatedPhoneOtp = getPhoneValidationError(current.phoneCode, current.phone) ? "" : createDemoOtp();
      }
      return next;
    });
    setNotice("");
    setFieldErrors((current) => {
      if (!current[key] && !(key === "phone" || key === "phoneCode" || key === "verificationMethod")) return current;
      const next = { ...current };
      delete next[key];
      if (key === "phone" || key === "phoneCode" || key === "verificationMethod") {
        delete next.phone;
        delete next.phoneOtp;
      }
      return next;
    });
  }

  function clearBusinessImageError() {
    setFieldErrors((current) => {
      if (!current.businessImage) return current;
      const next = { ...current };
      delete next.businessImage;
      return next;
    });
  }

  function handleBusinessImageChange(file: File | null) {
    setNotice("");
    clearBusinessImageError();

    if (!file) {
      setForm((current) => ({ ...current, businessImageName: "", businessImagePreview: "" }));
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setForm((current) => ({ ...current, businessImageName: "", businessImagePreview: "" }));
      setFieldErrors((current) => ({ ...current, businessImage: "Upload a JPG, PNG, or WebP image." }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setForm((current) => ({ ...current, businessImageName: "", businessImagePreview: "" }));
      setFieldErrors((current) => ({ ...current, businessImage: "Image size must be 5 MB or less." }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({
        ...current,
        businessImageName: file.name,
        businessImagePreview: typeof reader.result === "string" ? reader.result : "",
      }));
    };
    reader.readAsDataURL(file);
  }

  function selectListingPlan(plan: string) {
    updateField("plan", plan);
    setPaidPlan("");
    setPaymentReference("");
    setPaymentReceipt(null);
    setIsProcessingPayment(false);
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.plan;
      delete next.payment;
      return next;
    });
  }

  async function completeDummyPayment(receipt: ServicePaymentReceipt) {
    if (!form.plan || isProcessingPayment) {
      return;
    }

    setIsProcessingPayment(true);
    setNotice("");
    try {
      const verified = receipt.totalAmount > 0 ? await startRazorpayPayment({ amount: receipt.totalAmount, currency: receipt.currency, receipt: `SERVICE-${form.plan}-${Date.now()}`, description: "Chao Desi service provider plan" }) : undefined;
      setPaidPlan(form.plan);
      setPaymentReference(verified?.paymentReference || "FREE");
      setPaymentReceipt({ ...receipt, provider: receipt.totalAmount > 0 ? "Razorpay" : "Free", paymentToken: verified?.paymentToken });
      setFieldErrors((current) => {
        const next = { ...current };
        delete next.plan;
        delete next.payment;
        return next;
      });
    } catch (error) {
      // Prefer the API's own message (e.g. "Razorpay is not configured.") over axios's
      // generic "Request failed with status code 400".
      const apiMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setNotice(apiMessage || (error instanceof Error ? error.message : "Payment could not be completed."));
    } finally { setIsProcessingPayment(false); }
  }

  function updateLocation(index: number, value: Partial<LocationForm>) {
    setNotice("");
    setFieldErrors((current) => {
      const key = index === 0 ? "primaryLocation" : `branchLocation${index}`;
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });

    if (index === 0) {
      setPrimaryLocation((current) => ({ ...current, ...value }));
      return;
    }

    setBranches((current) => current.map((branch, branchIndex) => branchIndex === index - 1 ? { ...branch, ...value } : branch));
  }

  function chooseCategory(category: AllServiceCategoryOption) {
    setSelectedCategory(category);
    setSelectedDetailedIds([]);
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.serviceCategory;
      delete next.detailedServices;
      return next;
    });
    updateField("serviceSearch", category.name);
  }

  function toggleDetailed(id: number) {
    setSelectedDetailedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    setFieldErrors((current) => {
      if (!current.detailedServices) return current;
      const next = { ...current };
      delete next.detailedServices;
      return next;
    });
  }

  function toggleValue(value: string, current: string[], setter: (value: string[]) => void) {
    setter(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  }

  function updateServicePackage(index: number, key: keyof ServicePackageForm, value: string) {
    setServicePackages((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item
      )
    );
  }

  function addServicePackage() {
    setServicePackages((current) =>
      [...current, { serviceName: "", priceText: "", description: "" }]
    );
  }

  function removeServicePackage(index: number) {
    setServicePackages((current) => {
      const next = current.filter((_, itemIndex) => itemIndex !== index);
      return next.length ? next : [{ serviceName: "", priceText: "", description: "" }];
    });
  }

  function addServiceArea(value: string) {
    const city = serviceAreaCities.find((item) => item.id === Number(value));
    if (!city) return;
    setAreas((current) => mergeServiceAreas(current, city.name));
    setFieldErrors((current) => {
      if (!current.serviceAreas) return current;
      const next = { ...current };
      delete next.serviceAreas;
      return next;
    });
  }

  function validatePhoneOtp() {
    const errors: FieldErrors = {};
    if (!form.phone.trim()) {
      errors.phone = "Enter a phone number before validating.";
    } else {
      const phoneError = getPhoneValidationError(form.phoneCode, form.phone);
      if (phoneError) errors.phone = phoneError;
    }

    if (!form.verificationMethod) {
      errors.phoneOtp = "Select SMS or Call to receive OTP.";
    }

    if (!form.verificationMethod) {
      // The user must choose how to receive the OTP before entering it.
    } else if (!form.phoneOtp.trim()) {
      errors.phoneOtp = "Enter the OTP received by phone.";
    } else if (!/^\d{4,6}$/.test(form.phoneOtp.trim())) {
      errors.phoneOtp = "Enter a valid 4 to 6 digit OTP.";
    } else if (form.generatedPhoneOtp && form.phoneOtp.trim() !== form.generatedPhoneOtp) {
      errors.phoneOtp = "OTP does not match. Enter the OTP shown above.";
    }

    if (Object.keys(errors).length) {
      setFieldErrors((current) => ({ ...current, ...errors }));
      setNotice("Please fix the highlighted fields.");
      scrollToFirstFieldError();
      return;
    }

    setForm((current) => ({ ...current, isPhoneVerified: true }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.phone;
      delete next.phoneOtp;
      return next;
    });
    setNotice("");
  }

  function validateSecondaryPhoneOtp() {
    const phoneError = getPhoneNumberValidationError(form.secondaryPhone);
    let error = phoneError;
    if (!error && !form.secondaryPhoneVerificationMethod) error = "Select SMS or Call to receive OTP.";
    if (!error && !form.secondaryPhoneOtp.trim()) error = "Enter the OTP received on the secondary phone.";
    if (!error && form.secondaryPhoneOtp.trim() !== form.generatedSecondaryPhoneOtp) error = "Invalid OTP.";
    if (error) {
      setFieldErrors((current) => ({ ...current, secondaryPhone: error }));
      return;
    }
    setForm((current) => ({ ...current, isSecondaryPhoneVerified: true }));
    setFieldErrors((current) => { const next = { ...current }; delete next.secondaryPhone; return next; });
  }

  async function sendEmailOtp() {
    const email = form.email.trim();
    if (!isValidEmail(email)) {
      setFieldErrors((current) => ({ ...current, email: "Enter a valid email address before sending OTP." }));
      return;
    }
    setIsEmailOtpBusy(true);
    setEmailOtp("");
    setIsEmailVerified(false);
    setEmailOtpMessage("");
    try {
      const result = await sendOtpApi(email, "ServicePosting", form.contactName);
      setIsEmailOtpSent(true);
      setEmailOtpMessage(result.message || "OTP sent to your email address.");
      setFieldErrors((current) => { const next = { ...current }; delete next.email; delete next.emailOtp; return next; });
    } catch (error) {
      setFieldErrors((current) => ({ ...current, emailOtp: error instanceof Error ? error.message : "Unable to send email OTP." }));
    } finally {
      setIsEmailOtpBusy(false);
    }
  }

  async function verifyEmailOtp() {
    if (!/^\d{4,6}$/.test(emailOtp.trim())) {
      setFieldErrors((current) => ({ ...current, emailOtp: "Enter the 4 to 6 digit OTP sent to your email." }));
      return;
    }
    setIsEmailOtpBusy(true);
    try {
      const result = await verifyOtpApi(form.email.trim(), emailOtp.trim(), "ServicePosting");
      setIsEmailVerified(true);
      setEmailOtpMessage(result.message || "Email verified successfully.");
      setFieldErrors((current) => { const next = { ...current }; delete next.email; delete next.emailOtp; return next; });
    } catch (error) {
      setFieldErrors((current) => ({ ...current, emailOtp: error instanceof Error ? error.message : "Email OTP verification failed." }));
    } finally {
      setIsEmailOtpBusy(false);
    }
  }

  async function sendSecondaryEmailOtp() {
    const email = form.secondaryEmail.trim();
    if (!isValidEmail(email)) {
      setFieldErrors((current) => ({ ...current, secondaryEmail: "Enter a valid secondary email before sending OTP." }));
      return;
    }
    if (email.toLowerCase() === form.email.trim().toLowerCase()) {
      setFieldErrors((current) => ({ ...current, secondaryEmail: "Secondary email must be different from the primary email." }));
      return;
    }
    setIsSecondaryEmailOtpBusy(true);
    setSecondaryEmailOtp("");
    setIsSecondaryEmailVerified(false);
    setSecondaryEmailOtpMessage("");
    try {
      const result = await sendOtpApi(email, "ServicePosting", form.contactName);
      setIsSecondaryEmailOtpSent(true);
      setSecondaryEmailOtpMessage(result.message || "OTP sent to your secondary email address.");
      setFieldErrors((current) => { const next = { ...current }; delete next.secondaryEmail; delete next.secondaryEmailOtp; return next; });
    } catch (error) {
      setFieldErrors((current) => ({ ...current, secondaryEmailOtp: error instanceof Error ? error.message : "Unable to send secondary email OTP." }));
    } finally {
      setIsSecondaryEmailOtpBusy(false);
    }
  }

  async function verifySecondaryEmailOtp() {
    if (!/^\d{4,6}$/.test(secondaryEmailOtp.trim())) {
      setFieldErrors((current) => ({ ...current, secondaryEmailOtp: "Enter the 4 to 6 digit OTP sent to the secondary email." }));
      return;
    }
    setIsSecondaryEmailOtpBusy(true);
    try {
      const result = await verifyOtpApi(form.secondaryEmail.trim(), secondaryEmailOtp.trim(), "ServicePosting");
      setIsSecondaryEmailVerified(true);
      setSecondaryEmailOtpMessage(result.message || "Secondary email verified successfully.");
      setFieldErrors((current) => { const next = { ...current }; delete next.secondaryEmail; delete next.secondaryEmailOtp; return next; });
    } catch (error) {
      setFieldErrors((current) => ({ ...current, secondaryEmailOtp: error instanceof Error ? error.message : "Secondary email OTP verification failed." }));
    } finally {
      setIsSecondaryEmailOtpBusy(false);
    }
  }

  function getSelectedServiceNames() {
    if (!selectedCategory) {
      return [];
    }

    return selectedCategory.subCategories.flatMap((subCategory) =>
      subCategory.detailedCategories
        .filter((detail) => selectedDetailedIds.includes(detail.id))
        .map((detail) => detail.name)
    );
  }

  async function generateAiServiceProfile() {
    if (!selectedCategory) {
      setAiProfileError("Select a service category first.");
      setAiProfileMessage("");
      return;
    }

    const selectedServices = getSelectedServiceNames();
    setIsAiGeneratingProfile(true);
    setAiProfileError("");
    setAiProfileMessage("");

    try {
      const response = await getListingAiSuggestions({
        mode: "listing",
        categoryName: selectedCategory.name,
        subCategory: selectedCategory.subCategories.map((subCategory) => subCategory.name).join(", "),
        detailCategory: selectedServices.join(", "),
        sellerName: form.businessName || form.contactName,
        title: form.businessName,
        description: form.description,
        businessDescription: form.description,
        city: primaryLocation.city,
        state: primaryLocation.state,
        country: primaryLocation.country,
        price: normalizeServicePackages(servicePackages).map((item) => `${item.serviceName}: ${item.priceText}`).join("; "),
        attributes: {
          providerType: form.providerType,
          tagline: form.tagline,
          delivery: form.delivery,
          serviceAreas: serviceAreas.join(", "),
          experience: form.experience,
          openDays: openDays.join(", "),
          payments: payments.join(", "),
          teamSize: form.teamSize,
          yearEstablished: form.yearEstablished,
        },
        fields: [
          { key: "businessTagline", label: "Business tagline", type: "text", required: false, options: [], value: form.tagline },
          { key: "businessDescription", label: "Business description", type: "textarea", required: true, options: [], value: form.description },
          { key: "package1Name", label: "Service package 1 name", type: "text", required: false, options: [], value: servicePackages[0]?.serviceName || "" },
          { key: "package1Price", label: "Service package 1 price", type: "text", required: false, options: [], value: servicePackages[0]?.priceText || "" },
          { key: "package1Description", label: "Service package 1 short description", type: "text", required: false, options: [], value: servicePackages[0]?.description || "" },
          { key: "package2Name", label: "Service package 2 name", type: "text", required: false, options: [], value: servicePackages[1]?.serviceName || "" },
          { key: "package2Price", label: "Service package 2 price", type: "text", required: false, options: [], value: servicePackages[1]?.priceText || "" },
          { key: "package2Description", label: "Service package 2 short description", type: "text", required: false, options: [], value: servicePackages[1]?.description || "" },
          { key: "package3Name", label: "Service package 3 name", type: "text", required: false, options: [], value: servicePackages[2]?.serviceName || "" },
          { key: "package3Price", label: "Service package 3 price", type: "text", required: false, options: [], value: servicePackages[2]?.priceText || "" },
          { key: "package3Description", label: "Service package 3 short description", type: "text", required: false, options: [], value: servicePackages[2]?.description || "" },
        ],
        prompt: "Generate clear customer-facing copy for a local service provider profile. Keep claims realistic and avoid guarantees that are not supported by the provided details.",
        characterLimit: 500,
        source: "customer",
      });

      const fieldValues = response.fieldValues || {};
      const nextDescription = (fieldValues.businessDescription || response.description || "").trim().slice(0, 500);
      const nextTagline = (fieldValues.businessTagline || response.shortTagline || "").trim().slice(0, 120);
      const nextPackages = selectedServices.map((serviceName, index) => ({
        serviceName: String(fieldValues[`package${index + 1}Name`] || servicePackages[index]?.serviceName || serviceName || selectedCategory.name).trim().slice(0, 120),
        priceText: String(fieldValues[`package${index + 1}Price`] || servicePackages[index]?.priceText || "Quote based").trim().slice(0, 60),
        description: String(fieldValues[`package${index + 1}Description`] || servicePackages[index]?.description || "").trim().slice(0, 220),
      }));

      if (nextDescription) {
        updateField("description", nextDescription);
      }

      if (nextTagline && !form.tagline.trim()) {
        updateField("tagline", nextTagline);
      }

      setServicePackages((current) => {
        const generatedNames = new Set(nextPackages.map((item) => item.serviceName.toLowerCase()));
        const existingExtraRows = current.filter((item) => !generatedNames.has(item.serviceName.toLowerCase()));
        return [...nextPackages, ...existingExtraRows];
      });
      setAiProfileMessage("AI profile copy added. Review before submitting.");
    } catch {
      setAiProfileError("OpenAI generation is not available right now.");
    } finally {
      setIsAiGeneratingProfile(false);
    }
  }

  async function generateAiBusinessImage() {
    const businessName = form.businessName.trim();
    const prompt = aiImagePrompt.trim();
    if (!businessName && !prompt) {
      setAiImageError("Enter a business name or image prompt first.");
      setAiImageMessage("");
      return;
    }

    setIsAiImageGenerating(true);
    setAiImageError("");
    setAiImageMessage("");

    try {
      const selectedServices = getSelectedServiceNames();
      const response = await generateListingAiImages({
        mode: "listing",
        categoryName: selectedCategory?.name || form.providerType || "Local service business",
        subCategory: selectedCategory?.subCategories.map((subCategory) => subCategory.name).join(", ") || "",
        detailCategory: selectedServices.join(", "),
        sellerName: businessName || form.contactName,
        city: primaryLocation.city,
        state: primaryLocation.state,
        country: primaryLocation.country,
        attributes: {
          businessName,
          providerType: form.providerType,
          tagline: form.tagline,
          prompt,
          delivery: form.delivery,
          location: formatLocation(primaryLocation),
          serviceAreas: serviceAreas.join(", "),
        },
        prompt: prompt || [
          `Create a professional business image for ${businessName || "a local service provider"}.`,
          selectedServices.length ? `Show the business providing ${selectedServices.join(", ")}.` : "",
          form.delivery ? `Service delivery: ${form.delivery}.` : "",
          "Use a realistic, welcoming commercial style without text or logos.",
        ].filter(Boolean).join(" "),
        generateProfile: true,
        generateCover: false,
        source: "customer",
      });

      const image = response.images.find((item) => item.type === "profile") || response.images[0];
      if (!image) {
        setAiImageError(response.errors[0] || "No image was generated.");
        return;
      }

      setForm((current) => ({
        ...current,
        businessImageName: image.fileName || "ai-business-image.png",
        businessImagePreview: `data:${image.mimeType};base64,${image.base64}`,
      }));
      clearBusinessImageError();
      setAiImageMessage("AI image generated and added. Review before submitting.");
    } catch (error) {
      setAiImageError(getListingAiImageErrorMessage(error));
    } finally {
      setIsAiImageGenerating(false);
    }
  }

  function validateStep(nextStep: number) {
    const errors: FieldErrors = {};

    if (step === 1) {
      if (form.businessName.trim().length < 3) {
        errors.businessName = "Enter a business name with at least 3 characters.";
      }

      if (!primaryLocation.location.trim()) {
        errors.primaryLocation = "Select a business location from the suggestions.";
      } else if (!primaryLocation.city.trim()) {
        errors.primaryLocation = "City is missing. Select a more specific city/address suggestion or enter city manually.";
      } else if (!primaryLocation.zip.trim() && getCountryCode(primaryLocation.country) === "us") {
        errors.primaryLocation = "ZIP code is missing. Select a city/address suggestion or enter ZIP code manually.";
      }

      if (!form.contactName.trim()) {
        errors.contactName = "Enter the business contact name.";
      }

      if (!form.email.trim()) {
        errors.email = "Enter an email address.";
      } else if (!isValidEmail(form.email)) {
        errors.email = "Enter a valid email address.";
      } else if (!isEmailVerified) {
        errors.emailOtp = "Verify the email address using OTP before continuing.";
      }

      if (showSecondaryEmail) {
        if (!isValidEmail(form.secondaryEmail)) {
          errors.secondaryEmail = "Enter a valid secondary email address.";
        } else if (form.secondaryEmail.trim().toLowerCase() === form.email.trim().toLowerCase()) {
          errors.secondaryEmail = "Secondary email must be different from the primary email.";
        } else if (!isSecondaryEmailVerified) {
          errors.secondaryEmailOtp = "Verify the secondary email using OTP before continuing.";
        }
      }

      if (showSecondaryPhone) {
        const secondaryPhoneError = getPhoneNumberValidationError(form.secondaryPhone);
        if (secondaryPhoneError) {
          errors.secondaryPhone = secondaryPhoneError;
        } else if (!form.secondaryPhoneVerificationMethod) {
          errors.secondaryPhone = "Select SMS or Call to verify the secondary phone.";
        } else if (!form.isSecondaryPhoneVerified) {
          errors.secondaryPhone = "Enter and validate the secondary phone OTP before continuing.";
        }
      }

      if (!form.phone.trim()) {
        errors.phone = "Enter a phone number.";
      } else if (getPhoneValidationError(form.phoneCode, form.phone)) {
        errors.phone = getPhoneValidationError(form.phoneCode, form.phone);
      } else if (!form.verificationMethod) {
        errors.phoneOtp = "Select SMS or Call to receive OTP.";
      } else if (!form.isPhoneVerified) {
        errors.phoneOtp = "Validate the phone number using OTP.";
      }

      if (Object.keys(errors).length) {
        setFieldErrors(errors);
        setNotice("Please fix the highlighted fields.");
        scrollToFirstFieldError();
        return false;
      }
    }

    if (step === 2) {
      if (!selectedCategory) {
        errors.serviceCategory = "Select the main service category.";
      }

      if (!selectedDetailedIds.length) {
        errors.detailedServices = "Select at least one detailed service.";
      }

      const nextAreas = mergeServiceAreas(areas, areaInput);
      if (!nextAreas.length) {
        errors.serviceAreas = "Add at least one service area.";
      }

      if (Object.keys(errors).length) {
        setFieldErrors(errors);
        setNotice("Please fix the highlighted fields.");
        scrollToFirstFieldError();
        return false;
      }

      if (nextAreas.length !== areas.length || areaInput.trim()) {
        setAreas(nextAreas);
        setAreaInput("");
      }
    }

    if (step === 3) {
      if (form.description.trim().length < 20) {
        errors.description = "Add a business description with at least 20 characters.";
      }

      if (form.yearEstablished.trim() && Number(form.yearEstablished) < 0) {
        errors.yearEstablished = "Year established cannot be negative.";
      }

      const packageError = getServicePackageError(servicePackages);
      if (packageError) {
        errors.pricingPackages = packageError;
      }

      if (Object.keys(errors).length) {
        setFieldErrors(errors);
        setNotice("Please fix the highlighted fields.");
        scrollToFirstFieldError();
        return false;
      }
    }

    setFieldErrors({});
    setNotice("");
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
    return true;
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (isSubmitting) {
      return;
    }

    if (form.yearEstablished.trim() && Number(form.yearEstablished) < 0) {
      setFieldErrors({ yearEstablished: "Year established cannot be negative." });
      setNotice("Please fix the highlighted fields.");
      setStep(3);
      scrollToFirstFieldError();
      return;
    }
    const packageError = getServicePackageError(servicePackages);
    if (packageError) {
      setFieldErrors({ pricingPackages: packageError });
      setNotice("Please fix the highlighted fields.");
      setStep(3);
      scrollToFirstFieldError();
      return;
    }

    if (!selectedCategory || !selectedDetailedIds.length || !form.plan || !isSelectedPlanPaid || !acceptedTerms) {
      const errors: FieldErrors = {};
      if (!selectedCategory) errors.serviceCategory = "Select the main service category.";
      if (!selectedDetailedIds.length) errors.detailedServices = "Select at least one detailed service.";
      if (!form.plan) errors.plan = "Select one paid service plan.";
      if (form.plan && !isSelectedPlanPaid) errors.payment = "Complete payment before submitting your service posting.";
      if (!acceptedTerms) errors.terms = "Accept the terms to submit your service posting.";
      setFieldErrors(errors);
      setNotice("Please fix the highlighted fields.");
      scrollToFirstFieldError();
      return;
    }

    const locations: AllServicePostingLocation[] = [primaryLocation, ...branches]
      .map((location, index) => ({
        label: location.label || (index === 0 ? "Primary location" : `Branch ${index}`),
        formattedAddress: formatLocation(location),
        streetAddress: location.location,
        city: location.city,
        state: location.state,
        postalCode: location.zip,
        country: location.country,
        latitude: location.latitude,
        longitude: location.longitude,
        isPrimary: index === 0,
      }))
      .filter((location) => location.formattedAddress);
    serviceAreas.forEach((city) => {
      if (locations.some((location) => location.city?.toLowerCase() === city.toLowerCase())) return;
      locations.push({
        label: "Service area",
        formattedAddress: [city, primaryLocation.state, primaryLocation.country].filter(Boolean).join(", "),
        city,
        state: primaryLocation.state,
        country: primaryLocation.country,
        isPrimary: false,
      });
    });

    try {
      setIsSubmitting(true);
      const posting = await createAllServicePosting({
        providerType: form.providerType,
        businessName: form.businessName.trim(),
        tagline: form.tagline.trim(),
        primaryServiceLocation: locations[0]?.formattedAddress || formatLocation(primaryLocation),
        serviceLocations: locations,
        allServiceCategoryId: selectedCategory.id,
        serviceName: selectedCategory.name,
        selectedDetailedCategoryIds: selectedDetailedIds,
        experienceYears: yearsToNumber(form.experience),
        timeZone: "EST",
        description: form.description.trim(),
        workingMode: form.delivery,
        openDays,
        pricingPackages: normalizeServicePackages(servicePackages),
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        secondaryEmail: showSecondaryEmail ? form.secondaryEmail.trim() : undefined,
        phoneCountryCode: form.phoneCode,
        phoneNumber: form.phone.trim(),
        verificationMethod: form.verificationMethod,
        isPhoneVerified: form.isPhoneVerified,
        packageCode: form.plan,
        paymentReference,
        paymentToken: paymentReceipt?.paymentToken,
        paymentProvider: paymentReceipt?.provider || "Razorpay",
        currency: paymentReceipt?.currency,
        couponCode: paymentReceipt?.couponCode || undefined,
        saveAsDraft: false,
      });
      setSuccessReference(String(posting.id));
    } catch (error) {
      const message = getErrorMessage(error);
      setNotice(message);
      if (message.toLowerCase().includes("verify the email address using otp")) {
        setIsEmailVerified(false);
        setIsEmailOtpSent(false);
        setEmailOtp("");
        setFieldErrors((current) => ({ ...current, emailOtp: "Email verification expired. Send and verify a new OTP." }));
        setStep(1);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (successReference) {
    return (
      <main className="spa-biz-page">
        <PaymentProcessingOverlay visible={isProcessingPayment} />
        <TemplateHeader />
        <section className="spaw-wrap">
          <div className="container">
            <div className="spaw-success" style={{ display: "block" }}>
              <i className="material-icons">check_circle</i>
              <h2>You're all set!</h2>
              <p>Thanks for submitting your business details. Reference #{successReference}. Our team will review your listing and notify you once it goes live.</p>
              <a href="/" className="spaw-btn spaw-btn-next">Back to Home</a>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="spa-biz-page">
      <PaymentProcessingOverlay visible={isProcessingPayment} />
      <TemplateHeader />

      <section className="spaw-page-head">
        <div className="container">
          <nav className="spaw-crumb" aria-label="breadcrumb">
            <a href="/">Home</a><span>/</span><a href="/all-services">All Services</a><span>/</span><span className="spaw-crumb-cur">Post Your Business</span>
          </nav>
          <h1>{currentMeta.title}</h1>
          <p>{currentMeta.subtitle}</p>
          <Stepper step={step} onStep={(targetStep) => {
            if (targetStep <= step) {
              setStep(targetStep);
              return;
            }
            validateStep(targetStep);
          }} />
        </div>
      </section>

      <section className="spaw-wrap">
        <div className="container">
          <div className="spaw-layout">
            <div className="spaw-main">
              <form id="spawForm" onSubmit={submit}>
                {step === 1 ? (
                  <StepBasic
                    form={form}
                    primaryLocation={primaryLocation}
                    branches={branches}
                    errors={fieldErrors}
                    showSecondaryEmail={showSecondaryEmail}
                    showSecondaryPhone={showSecondaryPhone}
                    showWhatsapp={showWhatsapp}
                    showLandline={showLandline}
                    onField={updateField}
                    onLocation={updateLocation}
                    onAddBranch={() => setBranches((current) => [...current, blankLocation(`Branch ${current.length + 1}`, homeLocationDefaults.country)])}
                    onRemoveBranch={(index) => setBranches((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    onValidatePhoneOtp={validatePhoneOtp}
                    onValidateSecondaryPhoneOtp={validateSecondaryPhoneOtp}
                    emailOtp={emailOtp}
                    isEmailOtpSent={isEmailOtpSent}
                    isEmailVerified={isEmailVerified}
                    isEmailOtpBusy={isEmailOtpBusy}
                    emailOtpMessage={emailOtpMessage}
                    onEmailOtp={setEmailOtp}
                    onSendEmailOtp={sendEmailOtp}
                    onVerifyEmailOtp={verifyEmailOtp}
                    secondaryEmailOtp={secondaryEmailOtp}
                    isSecondaryEmailOtpSent={isSecondaryEmailOtpSent}
                    isSecondaryEmailVerified={isSecondaryEmailVerified}
                    isSecondaryEmailOtpBusy={isSecondaryEmailOtpBusy}
                    secondaryEmailOtpMessage={secondaryEmailOtpMessage}
                    onSecondaryEmailOtp={setSecondaryEmailOtp}
                    onSendSecondaryEmailOtp={sendSecondaryEmailOtp}
                    onVerifySecondaryEmailOtp={verifySecondaryEmailOtp}
                    onToggleSecondaryEmail={(value) => {
                      setShowSecondaryEmail(value);
                      if (!value) {
                        updateField("secondaryEmail", "");
                      }
                    }}
                    onToggleSecondaryPhone={(value) => {
                      setShowSecondaryPhone(value);
                      if (!value) updateField("secondaryPhone", "");
                    }}
                    onToggleWhatsapp={setShowWhatsapp}
                    onToggleLandline={setShowLandline}
                  />
                ) : null}

                {step === 2 ? (
                  <StepService
                    form={form}
                    filteredCategories={filteredCategories}
                    selectedCategory={selectedCategory}
                    selectedDetailedIds={selectedDetailedIds}
                    areas={areas}
                    availableCities={serviceAreaCities}
                    loadingCities={loadingServiceAreaCities}
                    errors={fieldErrors}
                    onSelectArea={addServiceArea}
                    onRemoveArea={(index) => setAreas((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    onChooseCategory={chooseCategory}
                    onField={updateField}
                    onToggleDetailed={toggleDetailed}
                    onBusinessImageChange={handleBusinessImageChange}
                    onBusinessImageRemove={() => handleBusinessImageChange(null)}
                    aiImagePrompt={aiImagePrompt}
                    aiImageMessage={aiImageMessage}
                    aiImageError={aiImageError}
                    isAiImageGenerating={isAiImageGenerating}
                    onAiImagePrompt={setAiImagePrompt}
                    onGenerateAiImage={generateAiBusinessImage}
                  />
                ) : null}

                {step === 3 ? (
                  <StepProfile
                    form={form}
                    openDays={openDays}
                    payments={payments}
                    servicePackages={servicePackages}
                    errors={fieldErrors}
                    aiMessage={aiProfileMessage}
                    aiError={aiProfileError}
                    isAiGenerating={isAiGeneratingProfile}
                    onGenerateAiProfile={generateAiServiceProfile}
                    onField={updateField}
                    onToggleDay={(day) => toggleValue(day, openDays, setOpenDays)}
                    onTogglePayment={(payment) => toggleValue(payment, payments, setPayments)}
                    onServicePackage={updateServicePackage}
                    onAddServicePackage={addServicePackage}
                    onRemoveServicePackage={removeServicePackage}
                  />
                ) : null}

                {step === 4 ? (
                  <StepReview
                    form={form}
                    primaryLocation={primaryLocation}
                    branches={branches}
                    selectedCategory={selectedCategory}
                    selectedDetailedIds={selectedDetailedIds}
                    servicePlans={servicePlans}
                    areas={serviceAreas}
                    openDays={openDays}
                    payments={payments}
                    servicePackages={servicePackages}
                    acceptedTerms={acceptedTerms}
                    isPaymentPaid={isSelectedPlanPaid}
                    isProcessingPayment={isProcessingPayment}
                    paymentReference={paymentReference}
                    errors={fieldErrors}
                    onGoto={setStep}
                    onPlan={selectListingPlan}
                    onCompletePayment={completeDummyPayment}
                    onTerms={(value) => {
                      setAcceptedTerms(value);
                      setFieldErrors((current) => {
                        if (!current.terms) return current;
                        const next = { ...current };
                        delete next.terms;
                        return next;
                      });
                    }}
                  />
                ) : null}
              </form>

              <div className="spaw-actions">
                <button type="button" className="spaw-btn spaw-btn-back" style={{ visibility: step === 1 ? "hidden" : "visible" }} onClick={() => setStep((current) => Math.max(1, current - 1))}>
                  <i className="material-icons">arrow_back</i> Back
                </button>
                <div className="spaw-actions-right">
                  {step < totalSteps ? (
                    <button type="button" className="spaw-btn spaw-btn-next" onClick={() => validateStep(step + 1)} disabled={isSubmitting}>Next</button>
                  ) : (
                    <button type="button" className="spaw-btn spaw-btn-submit app-loading-button" onClick={() => submit()} disabled={isSubmitting || !isSelectedPlanPaid} aria-busy={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <span className="app-button-spinner" aria-hidden="true"></span>
                          Submitting...
                        </>
                      ) : "Submit for Review"}
                    </button>
                  )}
                </div>
              </div>
              {notice ? <p className="spaw-tip-note" style={{ color: "#d12b2b", marginTop: 12 }}>{notice}</p> : null}
            </div>

            <aside className="spaw-side">
              <div className="spaw-side-card spaw-progress-card">
                <div className="spaw-progress-head">
                  <span>Completion status</span>
                  <b>{progress}% completed</b>
                </div>
                <div className="spaw-progress-track"><span className="spaw-progress-fill" style={{ width: `${progress}%` }} /></div>
              </div>
              <TipCard providerType={form.providerType} />
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}

function TemplateHeader() {
  return <UserHomeHeader hideAddAction />;
}

function Stepper({ step, onStep }: { step: number; onStep: (step: number) => void }) {
  return (
    <div className="spaw-stepper">
      {[1, 2, 3, 4].map((item, index) => (
        <FragmentStep key={item} item={item} activeStep={step} isLast={index === 3} onStep={onStep} />
      ))}
    </div>
  );
}

function FragmentStep({ item, activeStep, isLast, onStep }: { item: number; activeStep: number; isLast: boolean; onStep: (step: number) => void }) {
  return (
    <>
      <div className={`spaw-step-item ${item === activeStep ? "active" : ""} ${item < activeStep ? "completed" : ""}`} onClick={() => onStep(item)}>
        <span className="spaw-step-circle">{item < activeStep ? <i className="material-icons">check</i> : item}</span>
      </div>
      {!isLast ? <span className={`spaw-step-track ${item < activeStep ? "filled" : ""}`} /> : null}
    </>
  );
}

function StepBasic({
  form,
  primaryLocation,
  branches,
  errors,
  showSecondaryEmail,
  showSecondaryPhone,
  showWhatsapp,
  showLandline,
  onField,
  onLocation,
  onAddBranch,
  onRemoveBranch,
  onValidatePhoneOtp,
  onValidateSecondaryPhoneOtp,
  emailOtp,
  isEmailOtpSent,
  isEmailVerified,
  isEmailOtpBusy,
  emailOtpMessage,
  onEmailOtp,
  onSendEmailOtp,
  onVerifyEmailOtp,
  secondaryEmailOtp,
  isSecondaryEmailOtpSent,
  isSecondaryEmailVerified,
  isSecondaryEmailOtpBusy,
  secondaryEmailOtpMessage,
  onSecondaryEmailOtp,
  onSendSecondaryEmailOtp,
  onVerifySecondaryEmailOtp,
  onToggleSecondaryEmail,
  onToggleSecondaryPhone,
  onToggleWhatsapp,
  onToggleLandline,
}: {
  form: PostingForm;
  primaryLocation: LocationForm;
  branches: LocationForm[];
  errors: FieldErrors;
  showSecondaryEmail: boolean;
  showSecondaryPhone: boolean;
  showWhatsapp: boolean;
  showLandline: boolean;
  onField: <K extends keyof PostingForm>(key: K, value: PostingForm[K]) => void;
  onLocation: (index: number, value: Partial<LocationForm>) => void;
  onAddBranch: () => void;
  onRemoveBranch: (index: number) => void;
  onValidatePhoneOtp: () => void;
  onValidateSecondaryPhoneOtp: () => void;
  emailOtp: string;
  isEmailOtpSent: boolean;
  isEmailVerified: boolean;
  isEmailOtpBusy: boolean;
  emailOtpMessage: string;
  onEmailOtp: (value: string) => void;
  onSendEmailOtp: () => void;
  onVerifyEmailOtp: () => void;
  secondaryEmailOtp: string;
  isSecondaryEmailOtpSent: boolean;
  isSecondaryEmailVerified: boolean;
  isSecondaryEmailOtpBusy: boolean;
  secondaryEmailOtpMessage: string;
  onSecondaryEmailOtp: (value: string) => void;
  onSendSecondaryEmailOtp: () => void;
  onVerifySecondaryEmailOtp: () => void;
  onToggleSecondaryEmail: (value: boolean) => void;
  onToggleSecondaryPhone: (value: boolean) => void;
  onToggleWhatsapp: (value: boolean) => void;
  onToggleLandline: (value: boolean) => void;
}) {
  return (
    <div className="spaw-panel active">
      <div className="spaw-field-block">
        <label className="spaw-label">What best describes your business or profession? <span className="spaw-req">*</span></label>
        <div className="spaw-prof-grid">
          {professionOptions.map(([title, description]) => (
            <label className={`spaw-prof-card ${form.providerType === title ? "active" : ""}`} key={title}>
              <input type="radio" checked={form.providerType === title} onChange={() => onField("providerType", title)} />
              <span className="spaw-prof-radio" />
              <span className="spaw-prof-text"><strong>{title}</strong><em>{description}</em></span>
            </label>
          ))}
        </div>
      </div>

      <TextField label="Enter Your Business Name ?" required small="(Min. 3 characters)" value={form.businessName} error={errors.businessName} onChange={(value) => onField("businessName", value)} placeholder="Business name" />
      <TextField label="Your Business Motto?" value={form.tagline} onChange={(value) => onField("tagline", value)} placeholder="Business tagline" />
      <LocationFields title="Business Service Location?" location={primaryLocation} index={0} error={errors.primaryLocation} onChange={onLocation} />

      <div className="spaw-check-row">
        <label className="spaw-checkbox">
          <input type="checkbox" checked={branches.length > 0} onChange={(event) => event.target.checked ? onAddBranch() : branches.forEach((_, index) => onRemoveBranch(index))} />
          <span /> Do you have other business locations?
        </label>
      </div>
      {branches.length ? (
        <div className="spaw-branch-wrap" style={{ display: "block" }}>
          <div className="spaw-branch-list">
            {branches.map((branch, index) => (
              <BranchLocationRow
                branch={branch}
                index={index}
                key={`${branch.label}-${index}`}
                onChange={(value) => onLocation(index + 1, value)}
                onRemove={() => onRemoveBranch(index)}
              />
            ))}
          </div>
          <button type="button" className="spaw-add-link" onClick={onAddBranch}><i className="material-icons">add</i> Add another branch</button>
        </div>
      ) : null}

      <TextField label="Official Business Contact" required value={form.contactName} error={errors.contactName} onChange={(value) => onField("contactName", value)} placeholder="Contact name" />
      <div className={`spaw-field-block spaw-email-verify${errors.email || errors.emailOtp ? " spaw-input-error" : ""}`}>
        <label className="spaw-label">Email <span className="spaw-req">*</span><small>This email address will be used to access your dashboard and receive all responses.</small></label>
        <div className="spaw-otp-row">
          <input type="email" className={`spaw-input${errors.email ? " is-invalid" : ""}`} value={form.email} onChange={(event) => onField("email", event.target.value)} placeholder="Email address" disabled={isEmailVerified} />
          <button type="button" className="spaw-otp-btn" onClick={onSendEmailOtp} disabled={isEmailOtpBusy || isEmailVerified || !form.email.trim()}>{isEmailOtpBusy && !isEmailOtpSent ? "Sending..." : isEmailVerified ? "Verified" : isEmailOtpSent ? "Resend OTP" : "Send OTP"}</button>
        </div>
        <FieldError message={errors.email} />
        {isEmailOtpSent && !isEmailVerified ? <div className="spaw-otp-row"><input type="text" inputMode="numeric" className={`spaw-input${errors.emailOtp ? " is-invalid" : ""}`} value={emailOtp} onChange={(event) => onEmailOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter email OTP" /><button type="button" className="spaw-otp-btn" onClick={onVerifyEmailOtp} disabled={isEmailOtpBusy}>{isEmailOtpBusy ? "Verifying..." : "Verify OTP"}</button></div> : null}
        <FieldError message={errors.emailOtp} />
        {emailOtpMessage ? <div className={isEmailVerified ? "spaw-verify-success" : "spaw-demo-otp"}>{isEmailVerified ? "✓ " : ""}{emailOtpMessage}</div> : null}
      </div>
      <Toggle label="Add a secondary email address (Optional)" value={showSecondaryEmail} onChange={onToggleSecondaryEmail} />
      {showSecondaryEmail ? (
        <div className={`spaw-field-block spaw-email-verify${errors.secondaryEmail || errors.secondaryEmailOtp ? " spaw-input-error" : ""}`}>
          <label className="spaw-label">Secondary Email <span className="spaw-req">*</span><small>Verify this address before continuing.</small></label>
          <div className="spaw-otp-row">
            <input type="email" className={`spaw-input${errors.secondaryEmail ? " is-invalid" : ""}`} value={form.secondaryEmail} onChange={(event) => onField("secondaryEmail", event.target.value)} placeholder="Secondary email address" disabled={isSecondaryEmailVerified} />
            <button type="button" className="spaw-otp-btn" onClick={onSendSecondaryEmailOtp} disabled={isSecondaryEmailOtpBusy || isSecondaryEmailVerified || !form.secondaryEmail.trim()}>{isSecondaryEmailOtpBusy && !isSecondaryEmailOtpSent ? "Sending..." : isSecondaryEmailVerified ? "Verified" : isSecondaryEmailOtpSent ? "Resend OTP" : "Send OTP"}</button>
          </div>
          <FieldError message={errors.secondaryEmail} />
          {isSecondaryEmailOtpSent && !isSecondaryEmailVerified ? <div className="spaw-otp-row"><input type="text" inputMode="numeric" className={`spaw-input${errors.secondaryEmailOtp ? " is-invalid" : ""}`} value={secondaryEmailOtp} onChange={(event) => onSecondaryEmailOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter secondary email OTP" /><button type="button" className="spaw-otp-btn" onClick={onVerifySecondaryEmailOtp} disabled={isSecondaryEmailOtpBusy}>{isSecondaryEmailOtpBusy ? "Verifying..." : "Verify OTP"}</button></div> : null}
          <FieldError message={errors.secondaryEmailOtp} />
          {secondaryEmailOtpMessage ? <div className={isSecondaryEmailVerified ? "spaw-verify-success" : "spaw-demo-otp"}>{isSecondaryEmailVerified ? "✓ " : ""}{secondaryEmailOtpMessage}</div> : null}
        </div>
      ) : null}

      <div className={`spaw-field-block${errors.phone ? " spaw-input-error" : ""}`}>
        <label className="spaw-label">Phone <span className="spaw-req">*</span><small>All responses will be directed to the latest phone number updated here.</small></label>
        <div className="spaw-phone-group">
          <select className="spaw-phone-code" value={form.phoneCode} onChange={(event) => onField("phoneCode", event.target.value)}>
            <option value="+1">US (+1)</option><option value="+91">IN (+91)</option><option value="+44">UK (+44)</option><option value="+61">AU (+61)</option><option value="+971">UAE (+971)</option>
          </select>
          <input type="tel" className={`spaw-input${errors.phone ? " is-invalid" : ""}`} value={form.phone} onChange={(event) => onField("phone", event.target.value)} placeholder="Contact number" />
        </div>
        <FieldError message={errors.phone} />
        <div className="spaw-phone-verify">
          <div className="spaw-verify-methods" role="radiogroup" aria-label="Phone verification method">
            <label>
              <input name="phoneVerificationMethod" type="radio" checked={form.verificationMethod === "sms"} onChange={() => onField("verificationMethod", "sms")} />
              <span>SMS</span>
            </label>
            <label>
              <input name="phoneVerificationMethod" type="radio" checked={form.verificationMethod === "call"} onChange={() => onField("verificationMethod", "call")} />
              <span>Call</span>
            </label>
          </div>
          {form.verificationMethod && form.generatedPhoneOtp ? (
            <div className="spaw-demo-otp">
              Demo OTP sent by {form.verificationMethod === "sms" ? "SMS" : "Call"}: <strong>{form.generatedPhoneOtp}</strong>
            </div>
          ) : null}
          {form.generatedPhoneOtp || form.isPhoneVerified ? (
            <div className="spaw-otp-row">
              <input
                type="text"
                inputMode="numeric"
                className={`spaw-input${errors.phoneOtp ? " is-invalid" : ""}`}
                value={form.phoneOtp}
                onChange={(event) => onField("phoneOtp", event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter OTP"
                disabled={form.isPhoneVerified}
              />
              <button type="button" className="spaw-otp-btn" onClick={onValidatePhoneOtp} disabled={form.isPhoneVerified}>
                {form.isPhoneVerified ? "Validated" : "Validate"}
              </button>
            </div>
          ) : null}
          <FieldError message={errors.phoneOtp} />
          {form.isPhoneVerified ? <div className="spaw-verify-success">Phone number validated by {form.verificationMethod === "sms" ? "SMS" : "Call"}.</div> : null}
        </div>
      </div>
      <Toggle label="Would you like to add a secondary phone number?" value={showSecondaryPhone} onChange={onToggleSecondaryPhone} />
      {showSecondaryPhone ? (
        <div className={`spaw-field-block${errors.secondaryPhone ? " spaw-input-error" : ""}`}>
          <label className="spaw-label">Secondary Phone <span className="spaw-req">*</span><small>This number must be verified before continuing.</small></label>
          <PhoneNumberInput required disabled={form.isSecondaryPhoneVerified} value={form.secondaryPhone} onChange={(value) => onField("secondaryPhone", value)} placeholder="Secondary phone number" inputClassName="spaw-input" selectClassName="spaw-phone-code" />
          <div className="spaw-phone-verify">
            <div className="spaw-verify-methods" role="radiogroup" aria-label="Secondary phone verification method">
              <label><input name="secondaryPhoneVerificationMethod" type="radio" disabled={form.isSecondaryPhoneVerified} checked={form.secondaryPhoneVerificationMethod === "sms"} onChange={() => onField("secondaryPhoneVerificationMethod", "sms")} /><span>SMS</span></label>
              <label><input name="secondaryPhoneVerificationMethod" type="radio" disabled={form.isSecondaryPhoneVerified} checked={form.secondaryPhoneVerificationMethod === "call"} onChange={() => onField("secondaryPhoneVerificationMethod", "call")} /><span>Call</span></label>
            </div>
            {form.generatedSecondaryPhoneOtp ? <div className="spaw-demo-otp">Demo OTP sent by {form.secondaryPhoneVerificationMethod === "sms" ? "SMS" : "Call"}: <strong>{form.generatedSecondaryPhoneOtp}</strong></div> : null}
            {form.generatedSecondaryPhoneOtp || form.isSecondaryPhoneVerified ? <div className="spaw-otp-row"><input type="text" inputMode="numeric" className={`spaw-input${errors.secondaryPhone ? " is-invalid" : ""}`} value={form.secondaryPhoneOtp} disabled={form.isSecondaryPhoneVerified} onChange={(event) => onField("secondaryPhoneOtp", event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter secondary phone OTP" /><button type="button" className="spaw-otp-btn" disabled={form.isSecondaryPhoneVerified} onClick={onValidateSecondaryPhoneOtp}>{form.isSecondaryPhoneVerified ? "Validated" : "Validate OTP"}</button></div> : null}
            <FieldError message={errors.secondaryPhone} />
            {form.isSecondaryPhoneVerified ? <div className="spaw-verify-success">Secondary phone number validated by {form.secondaryPhoneVerificationMethod === "sms" ? "SMS" : "Call"}.</div> : null}
          </div>
        </div>
      ) : null}
      <Toggle label="Would you like to add a WhatsApp number?" value={showWhatsapp} onChange={onToggleWhatsapp} />
      {showWhatsapp ? <TextField value={form.whatsapp} onChange={(value) => onField("whatsapp", value)} placeholder="WhatsApp number" /> : null}
      <Toggle label="Would you like to add a landline number?" value={showLandline} onChange={onToggleLandline} />
      {showLandline ? <TextField value={form.landline} onChange={(value) => onField("landline", value)} placeholder="Landline number" /> : null}
    </div>
  );
}

function LocationFields({ title, location, index, error, onChange }: { title: string; location: LocationForm; index: number; error?: string; onChange: (index: number, value: Partial<LocationForm>) => void }) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const selectedLocationRef = useRef("");
  const locationPlaceholder = index === 0 ? "Location" : "Branch location";

  function applySuggestion(suggestion: AddressSuggestion) {
    selectedLocationRef.current = suggestion.location;
    onChange(index, suggestion);
    setSuggestions([]);
    setIsOpen(false);

    if (suggestion.zip) {
      return;
    }

    const controller = new AbortController();
    lookupCityPostalCode(suggestion.city, suggestion.state, suggestion.country || location.country, controller.signal)
      .then((zip) => {
        if (zip) {
          onChange(index, { zip });
        }
      })
      .catch(() => undefined);
  }

  useEffect(() => {
    const query = location.location.trim();
    if (query && query === selectedLocationRef.current) {
      setSuggestions([]);
      setIsOpen(false);
      return undefined;
    }

    if (query.length < 4) {
      setSuggestions([]);
      setIsOpen(false);
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      searchAddressSuggestions(`${query}${location.state ? `, ${location.state}` : ""}`, location.country, controller.signal)
        .then((items) => {
          setSuggestions(items);
          setIsOpen(items.length > 0);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSuggestions([]);
            setIsOpen(false);
          }
        });
    }, 500);

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [location.country, location.location]);

  return (
    <div className="spaw-field-block">
      <label className="spaw-label">{title} <span className="spaw-req">*</span></label>
      <div className={`spaw-branch-wrap spaw-location-compact${error ? " spaw-input-error" : ""}`} style={{ marginTop: 0 }}>
        <div className="spaw-location-block">
          <div className="spaw-search-wrap spaw-branch-search">
            <input
          type="text"
          placeholder={locationPlaceholder}
              value={location.location}
              className={error ? "is-invalid" : ""}
              onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}
              onChange={(event) => {
                selectedLocationRef.current = "";
                onChange(index, { location: event.target.value });
                setIsOpen(true);
              }}
              onFocus={() => suggestions.length && setIsOpen(true)}
            />
            {isOpen && suggestions.length ? (
              <ul className="spaw-suggest-list" style={{ display: "block" }}>
                {suggestions.map((suggestion) => (
                  <li
                    key={`${suggestion.displayName}-${suggestion.latitude}-${suggestion.longitude}`}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      applySuggestion(suggestion);
                    }}
                  >
                    <strong>{suggestion.location || suggestion.displayName}</strong>
                    <span>{suggestion.displayName}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <CascadingLocationDropdowns
            location={location}
            invalid={Boolean(error)}
            onChange={(value) => onChange(index, value)}
          />
          <div className="spaw-location-row">
            <input type="text" className={error ? "is-invalid" : ""} placeholder="Zipcode" value={location.zip} onChange={(event) => onChange(index, { zip: event.target.value })} />
          </div>
        </div>
        <FieldError message={error} />
      </div>
    </div>
  );
}

function normalizeLocationName(value: string) {
  return value.trim().toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
}

function findLocationOption<T extends { name: string; code?: string }>(options: T[], value: string) {
  const target = normalizeLocationName(value);
  if (!target) return undefined;
  return options.find((option) =>
    normalizeLocationName(option.name) === target || normalizeLocationName(option.code || "") === target);
}

function CascadingLocationDropdowns({
  location,
  invalid,
  onChange,
}: {
  location: LocationForm;
  invalid?: boolean;
  onChange: (value: Partial<LocationForm>) => void;
}) {
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [states, setStates] = useState<StateOption[]>([]);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);

  const selectedCountry = useMemo(
    () => findLocationOption(countries, location.country),
    [countries, location.country],
  );
  const selectedState = useMemo(
    () => findLocationOption(states, location.state),
    [states, location.state],
  );
  const selectedCity = useMemo(
    () => findLocationOption(cities, location.city),
    [cities, location.city],
  );

  useEffect(() => {
    let active = true;
    getLocationCountries()
      .then((items) => active && setCountries(items))
      .catch(() => active && setCountries([]))
      .finally(() => active && setLoadingCountries(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setStates([]);
    setCities([]);
    if (!selectedCountry) return () => { active = false; };
    setLoadingStates(true);
    getLocationStates(selectedCountry.id)
      .then((items) => active && setStates(items))
      .catch(() => active && setStates([]))
      .finally(() => active && setLoadingStates(false));
    return () => { active = false; };
  }, [selectedCountry?.id]);

  useEffect(() => {
    let active = true;
    setCities([]);
    if (!selectedState) return () => { active = false; };
    setLoadingCities(true);
    getLocationCities(selectedState.id)
      .then((items) => active && setCities(items))
      .catch(() => active && setCities([]))
      .finally(() => active && setLoadingCities(false));
    return () => { active = false; };
  }, [selectedState?.id]);

  return (
    <>
      <select
        aria-label="Country"
        className={invalid ? "is-invalid" : ""}
        disabled={loadingCountries}
        value={selectedCountry?.id || ""}
        onChange={(event) => {
          const country = countries.find((item) => item.id === Number(event.target.value));
          onChange({ country: country?.name || "", state: "", city: "", zip: "" });
        }}
      >
        <option value="">{loadingCountries ? "Loading countries…" : "Select country"}</option>
        {countries.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
      </select>
      <select
        aria-label="State or province"
        className={invalid ? "is-invalid" : ""}
        disabled={!selectedCountry || loadingStates}
        value={selectedState?.id || ""}
        onChange={(event) => {
          const state = states.find((item) => item.id === Number(event.target.value));
          onChange({ state: state?.name || "", city: "", zip: "" });
        }}
      >
        <option value="">{loadingStates ? "Loading states…" : "Select state / province"}</option>
        {states.map((state) => <option key={state.id} value={state.id}>{state.name}</option>)}
      </select>
      <select
        aria-label="City"
        className={invalid ? "is-invalid" : ""}
        disabled={!selectedState || loadingCities}
        value={selectedCity?.id || ""}
        onChange={(event) => {
          const city = cities.find((item) => item.id === Number(event.target.value));
          onChange({ city: city?.name || "" });
        }}
      >
        <option value="">{loadingCities ? "Loading cities…" : "Select city"}</option>
        {cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
      </select>
    </>
  );
}

function BranchLocationRow({
  branch,
  onChange,
  onRemove,
}: {
  branch: LocationForm;
  index: number;
  onChange: (value: Partial<LocationForm>) => void;
  onRemove: () => void;
}) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const selectedLocationRef = useRef("");

  function applySuggestion(suggestion: AddressSuggestion) {
    selectedLocationRef.current = suggestion.location;
    onChange(suggestion);
    setSuggestions([]);
    setIsOpen(false);

    if (suggestion.zip) {
      return;
    }

    const controller = new AbortController();
    lookupCityPostalCode(suggestion.city, suggestion.state, suggestion.country || branch.country, controller.signal)
      .then((zip) => {
        if (zip) {
          onChange({ zip });
        }
      })
      .catch(() => undefined);
  }

  useEffect(() => {
    const query = branch.location.trim();
    if (query && query === selectedLocationRef.current) {
      setSuggestions([]);
      setIsOpen(false);
      return undefined;
    }

    if (query.length < 4) {
      setSuggestions([]);
      setIsOpen(false);
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      searchAddressSuggestions(`${query}${branch.state ? `, ${branch.state}` : ""}`, branch.country, controller.signal)
        .then((items) => {
          setSuggestions(items);
          setIsOpen(items.length > 0);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSuggestions([]);
            setIsOpen(false);
          }
        });
    }, 500);

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [branch.country, branch.location]);

  return (
    <div className="spaw-location-block spaw-location-branch-block">
      <div className="spaw-search-wrap spaw-branch-search">
        <input
          type="text"
          value={branch.location}
          onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}
          onChange={(event) => {
            selectedLocationRef.current = "";
            onChange({ location: event.target.value });
            setIsOpen(true);
          }}
          onFocus={() => suggestions.length && setIsOpen(true)}
          placeholder="Branch location"
        />
        {isOpen && suggestions.length ? (
          <ul className="spaw-suggest-list" style={{ display: "block" }}>
            {suggestions.map((suggestion) => (
              <li
                key={`${suggestion.displayName}-${suggestion.latitude}-${suggestion.longitude}`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  applySuggestion(suggestion);
                }}
              >
                <strong>{suggestion.location || suggestion.displayName}</strong>
                <span>{suggestion.displayName}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <CascadingLocationDropdowns location={branch} onChange={onChange} />
      <div className="spaw-location-row">
        <input type="text" value={branch.zip} onChange={(event) => onChange({ zip: event.target.value })} placeholder="Zipcode" />
        <button type="button" className="spaw-branch-remove" onClick={onRemove}><i className="material-icons">close</i></button>
      </div>
    </div>
  );
}

function StepService({
  form,
  filteredCategories,
  selectedCategory,
  selectedDetailedIds,
  areas,
  availableCities,
  loadingCities,
  errors,
  onSelectArea,
  onRemoveArea,
  onChooseCategory,
  onField,
  onToggleDetailed,
  onBusinessImageChange,
  onBusinessImageRemove,
  aiImagePrompt,
  aiImageMessage,
  aiImageError,
  isAiImageGenerating,
  onAiImagePrompt,
  onGenerateAiImage,
}: {
  form: PostingForm;
  filteredCategories: AllServiceCategoryOption[];
  selectedCategory: AllServiceCategoryOption | null;
  selectedDetailedIds: number[];
  areas: string[];
  availableCities: CityOption[];
  loadingCities: boolean;
  errors: FieldErrors;
  onSelectArea: (value: string) => void;
  onRemoveArea: (index: number) => void;
  onChooseCategory: (category: AllServiceCategoryOption) => void;
  onField: <K extends keyof PostingForm>(key: K, value: PostingForm[K]) => void;
  onToggleDetailed: (id: number) => void;
  onBusinessImageChange: (file: File | null) => void;
  onBusinessImageRemove: () => void;
  aiImagePrompt: string;
  aiImageMessage: string;
  aiImageError: string;
  isAiImageGenerating: boolean;
  onAiImagePrompt: (value: string) => void;
  onGenerateAiImage: () => void;
}) {
  const [isServiceOpen, setIsServiceOpen] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const [isCityOpen, setIsCityOpen] = useState(false);
  const selectedServiceRef = useRef("");

  function chooseService(category: AllServiceCategoryOption) {
    selectedServiceRef.current = category.name;
    onChooseCategory(category);
    setIsServiceOpen(false);
  }

  return (
    <div className="spaw-panel active">
      <div className="spaw-field-block">
        <label className="spaw-label">How do you deliver your service? <span className="spaw-req">*</span></label>
        <div className="spaw-prof-grid spaw-delivery-grid">
          {["At customer location", "At my business location", "Both"].map((value) => (
            <label className={`spaw-prof-card ${form.delivery === value ? "active" : ""}`} key={value}>
              <input type="radio" checked={form.delivery === value} onChange={() => onField("delivery", value)} />
              <span className="spaw-prof-radio" />
              <span className="spaw-prof-text"><strong>{value}</strong><em>{value === "Both" ? "I offer both options." : value === "At customer location" ? "I visit the customer's home or office." : "Customers visit my shop, salon or office."}</em></span>
            </label>
          ))}
        </div>
      </div>

      <div className={`spaw-field-block${errors.serviceCategory ? " spaw-input-error" : ""}`}>
        <label className="spaw-label">Select the services your business provides. <span className="spaw-req">*</span><small>Enter a keyword and choose from the suggested results.</small></label>
        <div className="spaw-search-wrap">
          <i className="material-icons">search</i>
          <input
            type="text"
            className={`spaw-input${errors.serviceCategory ? " is-invalid" : ""}`}
            value={form.serviceSearch}
            onBlur={() => window.setTimeout(() => setIsServiceOpen(false), 120)}
            onChange={(event) => {
              selectedServiceRef.current = "";
              onField("serviceSearch", event.target.value);
              setIsServiceOpen(true);
            }}
            onFocus={() => {
              if (filteredCategories.length) {
                setIsServiceOpen(true);
              }
            }}
            placeholder="Eg: Astrologer, Home cleaning, Tutor, Immigration"
          />
          {isServiceOpen && filteredCategories.length ? (
            <ul className="spaw-suggest-list" style={{ display: "block" }}>
              {filteredCategories.map((category) => (
                <li
                  key={category.id}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    chooseService(category);
                  }}
                >
                  <strong>{category.name}</strong>
                  <span>{category.subCategories.flatMap((sub) => sub.detailedCategories).length} services available</span>
                </li>
              ))}
            </ul>
          ) : null}
          {isServiceOpen && form.serviceSearch.trim() && !filteredCategories.length ? (
            <div className="spaw-service-no-results" role="status">
              No matching service found. Try another keyword.
            </div>
          ) : null}
        </div>
        <FieldError message={errors.serviceCategory} />
      </div>

      {selectedCategory ? (
        <>
          <div className="spaw-selected-service" style={{ display: "block" }}>
            <div className="spaw-selected-head">
              <i className="material-icons">check_circle</i>
              <div><strong>{selectedCategory.name}</strong><span>{selectedCategory.subCategories.flatMap((sub) => sub.detailedCategories).length} services available</span></div>
              <button
                type="button"
                className="spaw-change-link"
                onClick={() => {
                  selectedServiceRef.current = "";
                  setIsServiceOpen(true);
                }}
              >
                Change
              </button>
            </div>
          </div>
          <div className={`spaw-field-block${errors.detailedServices ? " spaw-input-error" : ""}`} style={{ display: "block" }}>
            <label className="spaw-label">Select every service you provide. <span className="spaw-req">*</span></label>
            <div className="spaw-subcategory-groups">
              {/* A group with no detailed services has nothing to tick (e.g. "Visa"), so skip it. */}
              {selectedCategory.subCategories.filter((subCategory) => subCategory.detailedCategories.length > 0).map((subCategory) => (
                <section className="spaw-subcategory-group" key={subCategory.id}>
                  <div className="spaw-subcategory-head">
                    <h4>{subCategory.name}</h4>
                    <span>{subCategory.detailedCategories.length} services</span>
                  </div>
                  <div className="spaw-check-grid">
                    {subCategory.detailedCategories.map((detail) => (
                      <label className="spaw-check-pill" key={detail.id}>
                        <input type="checkbox" checked={selectedDetailedIds.includes(detail.id)} onChange={() => onToggleDetailed(detail.id)} />
                        <span>{detail.name}</span>
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <FieldError message={errors.detailedServices} />
          </div>
        </>
      ) : null}

      <BusinessImageUpload
        fileName={form.businessImageName}
        preview={form.businessImagePreview}
        error={errors.businessImage}
        onChange={onBusinessImageChange}
        onRemove={onBusinessImageRemove}
        aiPrompt={aiImagePrompt}
        aiMessage={aiImageMessage}
        aiError={aiImageError}
        isAiGenerating={isAiImageGenerating}
        onAiPrompt={onAiImagePrompt}
        onGenerateAiImage={onGenerateAiImage}
      />

      <div className={`spaw-field-block${errors.serviceAreas ? " spaw-input-error" : ""}`}>
        <label className="spaw-label">Which cities, towns, or neighborhoods do you serve? <span className="spaw-req">*</span></label>
        <div className="spaw-tag-input">
          <div className="spaw-tag-chips">
            {areas.map((area, index) => <span className="spaw-chip" key={area}>{area}<i className="material-icons" onClick={() => onRemoveArea(index)}>close</i></span>)}
          </div>
          <Autocomplete
            key={areas.join("|")}
            className="spaw-city-autocomplete"
            options={availableCities.filter((city) => !areas.some((area) => area.toLowerCase() === city.name.toLowerCase()))}
            getOptionLabel={(city) => city.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            loading={loadingCities}
            disabled={loadingCities || !availableCities.length}
            openOnFocus
            autoHighlight
            clearOnBlur
            value={null}
            onChange={(_, city) => {
              if (city) onSelectArea(String(city.id));
            }}
            noOptionsText="No cities found"
            renderInput={(params) => (
              <MuiTextField
                {...params}
                placeholder="Select a city"
                aria-label="Search and select a city"
              />
            )}
          />
          {false ? (
          <div className="spaw-city-picker" onBlur={() => window.setTimeout(() => setIsCityOpen(false), 120)}>
            <button
              type="button"
              className="spaw-city-picker-trigger"
              disabled={loadingCities || !availableCities.length}
              onClick={() => setIsCityOpen((current) => !current)}
            >
              <span>{loadingCities ? "Loading cities..." : "Select a city"}</span>
              <i className="material-icons">keyboard_arrow_down</i>
            </button>
            {isCityOpen ? (
              <div className="spaw-city-picker-menu">
                <div className="spaw-city-picker-search">
                  <i className="material-icons">search</i>
                  <input
                    type="search"
                    aria-label="Search cities"
                    placeholder="Search city"
                    autoComplete="off"
                    autoFocus
                    value={citySearch}
                    onChange={(event) => setCitySearch(event.target.value)}
                  />
                </div>
                <div className="spaw-city-picker-options">
            {false ? <option value="">
              {loadingCities
                ? "Loading cities…"
                : availableCities.length
                  ? `Select a city in ${availableCities[0] ? "the selected state" : "your state"}`
                  : "Select country and state on the first page"}
            </option> : null}
            {availableCities
              .filter((city) => !areas.some((area) => area.toLowerCase() === city.name.toLowerCase()))
              .filter((city) => city.name.toLowerCase().includes(citySearch.trim().toLowerCase()))
              .map((city) => (
                <button
                  type="button"
                  key={city.id}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onSelectArea(String(city.id));
                    setCitySearch("");
                    setIsCityOpen(false);
                  }}
                >
                  {city.name}
                </button>
              ))}
                </div>
              </div>
            ) : null}
          </div>
          ) : null}
        </div>
        <FieldError message={errors.serviceAreas} />
      </div>

      <div className="spaw-field-block">
        <label className="spaw-label">Years in business / experience</label>
        <select className="spaw-input" value={form.experience} onChange={(event) => onField("experience", event.target.value)}>
          <option value="">Select</option><option>Less than 1 year</option><option>1 - 3 years</option><option>3 - 5 years</option><option>5 - 10 years</option><option>10+ years</option>
        </select>
      </div>
    </div>
  );
}

function StepProfile({
  form,
  openDays,
  payments,
  servicePackages,
  errors,
  aiMessage,
  aiError,
  isAiGenerating,
  onGenerateAiProfile,
  onField,
  onToggleDay,
  onTogglePayment,
  onServicePackage,
  onAddServicePackage,
  onRemoveServicePackage,
}: {
  form: PostingForm;
  openDays: string[];
  payments: string[];
  servicePackages: ServicePackageForm[];
  errors: FieldErrors;
  aiMessage: string;
  aiError: string;
  isAiGenerating: boolean;
  onGenerateAiProfile: () => void;
  onField: <K extends keyof PostingForm>(key: K, value: PostingForm[K]) => void;
  onToggleDay: (day: string) => void;
  onTogglePayment: (payment: string) => void;
  onServicePackage: (index: number, key: keyof ServicePackageForm, value: string) => void;
  onAddServicePackage: () => void;
  onRemoveServicePackage: (index: number) => void;
}) {
  return (
    <div className="spaw-panel active">
      <div className="spaw-ai-helper">
        <div>
          <span className="material-icons" aria-hidden="true">photo_filter</span>
          <strong>OpenAI service profile helper</strong>
          <small>Generate description and service pricing ideas from your selected service details.</small>
        </div>
        <button type="button" onClick={onGenerateAiProfile} disabled={isAiGenerating}>
          {isAiGenerating ? "Generating..." : "Generate with AI"}
        </button>
        {aiMessage ? <p className="spaw-ai-helper__message">{aiMessage}</p> : null}
        {aiError ? <p className="spaw-ai-helper__error">{aiError}</p> : null}
      </div>
      <div className={`spaw-field-block${errors.description ? " spaw-input-error" : ""}`}>
        <label className="spaw-label">Introduce Your Business <span className="spaw-req">*</span><small>Tell customers about your services, experience, specialties, and what sets you apart.</small></label>
        <textarea className={`spaw-input spaw-textarea${errors.description ? " is-invalid" : ""}`} rows={5} value={form.description} onChange={(event) => onField("description", event.target.value.slice(0, 500))} placeholder="Describe your experience, specialties, certifications, and service guarantees..." />
        <div className="spaw-char-count"><span>{form.description.length}</span> / 500 characters</div>
        <FieldError message={errors.description} />
      </div>
      <div className="spaw-field-block spaw-row-2">
        <TextField label="Year established" type="number" value={form.yearEstablished} error={errors.yearEstablished} onChange={(value) => onField("yearEstablished", value)} placeholder="e.g., 2015" />
        <div><label className="spaw-label">Team size</label><select className="spaw-input" value={form.teamSize} onChange={(event) => onField("teamSize", event.target.value)}><option value="">Select</option><option>Just me</option><option>2 - 5 people</option><option>6 - 10 people</option><option>11 - 25 people</option><option>25+ people</option></select></div>
      </div>
      <div className="spaw-field-block"><label className="spaw-label">Working days &amp; hours</label><div className="spaw-days-grid">{days.map((day) => <label className="spaw-day-chip" key={day}><input type="checkbox" checked={openDays.includes(day)} onChange={() => onToggleDay(day)} /><span>{day}</span></label>)}</div></div>
      <div className="spaw-field-block spaw-row-2"><TextField label="Opening time" type="time" value={form.openTime} onChange={(value) => onField("openTime", value)} /><TextField label="Closing time" type="time" value={form.closeTime} onChange={(value) => onField("closeTime", value)} /></div>
      <div className="spaw-field-block"><label className="spaw-label">Payment modes accepted</label><div className="spaw-check-grid spaw-pay-grid">{paymentModes.map((mode) => <label className="spaw-check-pill" key={mode}><input type="checkbox" checked={payments.includes(mode)} onChange={() => onTogglePayment(mode)} /><span>{mode}</span></label>)}</div></div>
      <div className={`spaw-field-block${errors.pricingPackages ? " spaw-input-error" : ""}`}>
        <label className="spaw-label">
          Service pricing packages
          <small>Add the service names and prices customers should see on your detail page.</small>
        </label>
        <div className="spaw-service-package-list">
          {servicePackages.map((item, index) => (
            <div className="spaw-service-package-row" key={index}>
              <TextField label="Service name" value={item.serviceName} onChange={(value) => onServicePackage(index, "serviceName", value.slice(0, 120))} placeholder="e.g., Buying consultation" />
              <TextField label="Price" value={item.priceText} onChange={(value) => onServicePackage(index, "priceText", value.slice(0, 60))} placeholder="e.g., $49+ or Quote based" />
              <TextField label="Short description" value={item.description || ""} onChange={(value) => onServicePackage(index, "description", value.slice(0, 220))} placeholder="What is included?" />
              <button type="button" className="spaw-package-remove" onClick={() => onRemoveServicePackage(index)} aria-label="Remove service package">
                <i className="material-icons">delete</i>
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="spaw-add-package" onClick={onAddServicePackage}>
          <i className="material-icons">add</i>
          Add another service
        </button>
        <FieldError message={errors.pricingPackages} />
      </div>
      <TextField label="Website" small="(optional)" type="url" value={form.website} onChange={(value) => onField("website", value)} placeholder="https://www.yourbusiness.com" />
      <div className="spaw-field-block spaw-row-2"><TextField label="Facebook" type="url" value={form.facebook} onChange={(value) => onField("facebook", value)} placeholder="Facebook page URL" /><TextField label="Instagram" type="url" value={form.instagram} onChange={(value) => onField("instagram", value)} placeholder="Instagram profile URL" /></div>
    </div>
  );
}

function StepReview({
  form,
  primaryLocation,
  branches,
  selectedCategory,
  selectedDetailedIds,
  servicePlans,
  areas,
  openDays,
  payments,
  servicePackages,
  acceptedTerms,
  isPaymentPaid,
  isProcessingPayment,
  paymentReference,
  errors,
  onGoto,
  onPlan,
  onCompletePayment,
  onTerms,
}: {
  form: PostingForm;
  primaryLocation: LocationForm;
  branches: LocationForm[];
  selectedCategory: AllServiceCategoryOption | null;
  selectedDetailedIds: number[];
  servicePlans: ServicePlanCard[];
  areas: string[];
  openDays: string[];
  payments: string[];
  servicePackages: ServicePackageForm[];
  acceptedTerms: boolean;
  isPaymentPaid: boolean;
  isProcessingPayment: boolean;
  paymentReference: string;
  errors: FieldErrors;
  onGoto: (step: number) => void;
  onPlan: (value: string) => void;
  onCompletePayment: (receipt: ServicePaymentReceipt) => void;
  onTerms: (value: boolean) => void;
}) {
  const selectedPlan = servicePlans.find((plan) => plan.code === form.plan);
  const visiblePackages = normalizeServicePackages(servicePackages);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const planAmount = selectedPlan?.price || 0;
  const planCurrency = getCurrencyCodeForCountry(primaryLocation.country);
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const payAmount = Math.max(0, planAmount - discountAmount);

  useEffect(() => {
    setCouponCode("");
    setAppliedCoupon(null);
    setCouponMessage("");
  }, [form.plan]);

  async function applyServiceCoupon() {
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponMessage("Enter a coupon code.");
      return;
    }
    try {
      setIsApplyingCoupon(true);
      setCouponMessage("");
      const coupon = await validateAllServiceCoupon(code, form.plan);
      setAppliedCoupon({ code: coupon.code, discountAmount: coupon.discountAmount });
      setCouponMessage(`${coupon.code} applied successfully.`);
    } catch (error) {
      setAppliedCoupon(null);
      setCouponMessage(getErrorMessage(error));
    } finally {
      setIsApplyingCoupon(false);
    }
  }

  return (
    <div className="spaw-panel active">
      <p className="spaw-review-intro">Verify your business details below. If any information needs to be changed, you can edit it before submitting your listing for review.</p>
      <ReviewCard title="Basic information" step={1} onGoto={onGoto} rows={[["Profession type", form.providerType], ["Business name", form.businessName], ["Tagline", form.tagline], ["Location", [formatLocation(primaryLocation), ...branches.map(formatLocation)].filter(Boolean).join(" | ")], ["Contact name", form.contactName], ["Email", form.email], ["Phone", `${form.phoneCode} ${form.phone}`]]} />
      <ReviewCard title="Service & category" step={2} onGoto={onGoto} rows={[["Primary service", selectedCategory?.name || ""], ["Services selected", String(selectedDetailedIds.length)], ["Business image", form.businessImageName || "Not uploaded"], ["Areas served", areas.join(", ")], ["Service delivery", form.delivery], ["Years in business", form.experience]]} />
      <ReviewCard title="Business profile" step={3} onGoto={onGoto} rows={[["Description", form.description], ["Year established", form.yearEstablished], ["Team size", form.teamSize], ["Working days", openDays.join(", ")], ["Working hours", `${form.openTime} - ${form.closeTime}`], ["Payment modes", payments.join(", ")], ["Website", form.website]]} />
      {visiblePackages.length ? (
        <ReviewCard title="Service pricing" step={3} onGoto={onGoto} rows={visiblePackages.map((item) => [item.serviceName, `${item.priceText}${item.description ? ` - ${item.description}` : ""}`])} />
      ) : null}
      <div className={`spaw-field-block${errors.plan ? " spaw-input-error" : ""}`}>
        <label className="spaw-label">Choose your service plan <span className="spaw-req">*</span><small>Select one paid Add Service plan to continue.</small></label>
        <div className="spaw-plan-grid">
          {servicePlans.map((plan) => (
            <label className={`spaw-plan-card ${form.plan === plan.code ? "active" : ""} ${plan.isHighlighted ? "spaw-plan-premium" : ""}`} key={plan.code}>
              <input type="radio" checked={form.plan === plan.code} onChange={() => onPlan(plan.code)} />
              {plan.isHighlighted ? <span className="spaw-plan-badge">Popular</span> : null}
              <strong>{plan.name}</strong>
              <b style={{ color: "#ff6b00", fontSize: 22 }}>{formatServicePlanPrice(plan, primaryLocation.country)}</b>
              <small style={{ display: "block", fontWeight: 700, color: "#64748b" }}>{plan.duration}</small>
              <p>{plan.description}</p>
            </label>
          ))}
        </div>
        <FieldError message={errors.plan} />
      </div>

      <div className={`spaw-field-block${errors.payment ? " spaw-input-error" : ""}`}>
        <label className="spaw-label">Payment <span className="spaw-req">*</span><small>Complete payment before submitting the service posting.</small></label>
        <div className="plan-checkout">
          <div className="plan-checkout-bar"><span><i className="material-icons">lock</i> Secure Razorpay checkout</span><span>SERVER VERIFIED</span></div>
          {selectedPlan ? (
            <>
              <div className="plan-checkout-hero"><i className="material-icons">store</i><div><small>Local Service plan</small><h2>{selectedPlan.name}</h2><p>Complete your payment securely to submit this service listing.</p></div></div>
              <div className="plan-checkout-layout plan-checkout-layout-single">
                <div className="plan-checkout-steps">
                  <section className="plan-checkout-step is-open">
                    <div className="plan-checkout-step-head"><span>1</span><b>Terms &amp; Conditions</b><i className="material-icons">expand_less</i></div>
                    <div className="plan-checkout-step-body"><label className="plan-checkout-terms"><input type="checkbox" checked={acceptedTerms} onChange={(event) => onTerms(event.target.checked)} /> I agree to the Terms of Service, Privacy Policy and Refund Policy of Chao Desi.</label></div>
                  </section>
                  {isPaymentPaid ? <p style={{ color: "#008f67", fontWeight: 700 }}>Payment completed. Reference: {paymentReference}</p> : null}
                </div>
                <aside className="plan-checkout-summary">
                  <h3>Order Summary</h3><small>SERVICE PLAN</small>
                  <div className="plan-checkout-line"><span><b>{selectedPlan.name}</b><em>{selectedPlan.duration}</em></span><strong>{formatCurrencyAmount(planAmount, primaryLocation.country)}</strong></div>
                  <div className="plan-checkout-coupon"><label htmlFor="service-coupon">COUPON CODE</label><div><input id="service-coupon" value={couponCode} onChange={(event) => { setCouponCode(event.target.value); setCouponMessage(""); }} placeholder="Enter coupon code" disabled={isPaymentPaid} /><button type="button" onClick={applyServiceCoupon} disabled={isApplyingCoupon || isPaymentPaid}>{isApplyingCoupon ? "Checking..." : "Apply"}</button></div>{couponMessage ? <p className={appliedCoupon ? "is-success" : "is-error"}>{couponMessage}</p> : null}</div>
                  <div className="plan-checkout-fees"><div><span>Total Amount</span><b>{formatCurrencyAmount(planAmount, primaryLocation.country)}</b></div><div className="is-discount"><span>Discount Amount{appliedCoupon ? ` (${appliedCoupon.code})` : ""}</span><b>-{formatCurrencyAmount(discountAmount, primaryLocation.country)}</b></div></div>
                  <div className="plan-checkout-total"><span>Pay Amount</span><b>{formatCurrencyAmount(payAmount, primaryLocation.country)}</b></div>
                  {!isPaymentPaid ? <button type="button" className="plan-checkout-pay-now" onClick={() => onCompletePayment({ provider: "Razorpay", couponCode: appliedCoupon?.code || "", subtotalAmount: planAmount, discountAmount, totalAmount: payAmount, currency: planCurrency })} disabled={isProcessingPayment || !acceptedTerms}>{isProcessingPayment ? "Processing..." : <><i className="material-icons">lock</i> Pay securely with Razorpay</>}</button> : null}
                  {isPaymentPaid ? <button type="button" className="plan-checkout-pay-now" disabled><i className="material-icons">check_circle</i> Payment Completed</button> : null}
                  <p className="plan-checkout-secure"><i className="material-icons">verified_user</i> Secured by Razorpay</p>
                </aside>
              </div>
            </>
          ) : (
            <p style={{ margin: 0, padding: 22, color: "#64748b", fontWeight: 700 }}>Select a listing plan to view the payment checkout.</p>
          )}
        </div>
        <FieldError message={errors.payment} />
      </div>
      <FieldError message={errors.terms} />
    </div>
  );
}

function BusinessImageUpload({
  fileName,
  preview,
  error,
  onChange,
  onRemove,
  aiPrompt,
  aiMessage,
  aiError,
  isAiGenerating,
  onAiPrompt,
  onGenerateAiImage,
}: {
  fileName: string;
  preview: string;
  error?: string;
  onChange: (file: File | null) => void;
  onRemove: () => void;
  aiPrompt: string;
  aiMessage: string;
  aiError: string;
  isAiGenerating: boolean;
  onAiPrompt: (value: string) => void;
  onGenerateAiImage: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleRemove() {
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onRemove();
  }

  return (
    <div className={`spaw-field-block${error ? " spaw-input-error" : ""}`}>
      <label className="spaw-label">Business Image <small>Upload JPG, PNG, or WebP up to 5 MB.</small></label>
      <div
        className="spaw-image-upload"
        style={{
          display: "flex",
          gap: "18px",
          alignItems: "center",
          border: "1px dashed #d8e1ee",
          borderRadius: "8px",
          padding: "16px",
          background: "#fbfdff",
        }}
      >
        <div
          className="spaw-image-upload__preview"
          style={{
            width: "120px",
            height: "92px",
            borderRadius: "8px",
            overflow: "hidden",
            background: "#f2f5fa",
            border: "1px solid #dce5f1",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#718096",
            flex: "0 0 auto",
          }}
        >
          {preview ? (
            <img src={preview} alt="Business preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <i className="material-icons" aria-hidden="true">image</i>
          )}
        </div>
        <div className="spaw-image-upload__body" style={{ minWidth: 0, flex: "1 1 auto" }}>
          <div className="spaw-image-ai">
            <div className="spaw-image-ai__head">
              <span className="material-icons" aria-hidden="true">photo_filter</span>
              <div>
                <strong>Generate business image with OpenAI</strong>
                <small>Uses your selected services and delivery method automatically, or follows your custom prompt.</small>
              </div>
            </div>
            <textarea
              className="spaw-input spaw-image-ai__prompt"
              rows={2}
              value={aiPrompt}
              onChange={(event) => onAiPrompt(event.target.value.slice(0, 300))}
              placeholder="Optional custom prompt, e.g. modern storefront with clean warm lighting"
            />
            <button type="button" className="spaw-image-ai__button" onClick={onGenerateAiImage} disabled={isAiGenerating}>
              {isAiGenerating ? "Generating..." : preview ? "Regenerate AI Image" : "Generate AI Image"}
            </button>
            {aiMessage ? <p className="spaw-image-ai__message">{aiMessage}</p> : null}
            {aiError ? <p className="spaw-image-ai__error">{aiError}</p> : null}
          </div>
          <input
            ref={inputRef}
            type="file"
            className="spaw-input"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              onChange(event.target.files?.[0] || null);
              event.currentTarget.value = "";
            }}
          />
          {fileName ? <p style={{ margin: "10px 0 0", fontWeight: 700, color: "#0a1b36", wordBreak: "break-word" }}>{fileName}</p> : null}
          {preview ? (
            <button type="button" className="spaw-add-link" style={{ marginTop: "10px" }} onClick={handleRemove}>
              <i className="material-icons">close</i> Remove image
            </button>
          ) : null}
        </div>
      </div>
      <FieldError message={error} />
    </div>
  );
}

function ReviewCard({ title, rows, step, onGoto }: { title: string; rows: string[][]; step: number; onGoto: (step: number) => void }) {
  return (
    <div className="spaw-review-card">
      <h4>{title} <a href="#edit" onClick={(event) => { event.preventDefault(); onGoto(step); }}>Edit</a></h4>
      {rows.map(([label, value]) => <div className="spaw-review-row" key={label}><span>{label}</span><strong>{value || "-"}</strong></div>)}
    </div>
  );
}

function TipCard({ providerType }: { providerType: string }) {
  const option = professionOptions.find(([title]) => title === providerType) || professionOptions[0];
  return (
    <div className="spaw-side-card spaw-tip-card">
      <div className="spaw-tip-head"><span className="material-icons">person_pin_circle</span></div>
      <h4>{option[0]}</h4>
      <p>{option[1]}</p>
      <ul className="spaw-tip-list"><li>Use accurate contact details.</li><li>Add all branches and service areas.</li><li>Select only services you provide.</li></ul>
    </div>
  );
}

function TextField({ label, value, onChange, placeholder = "", type = "text", required = false, small = "", error = "" }: { label?: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string; required?: boolean; small?: string; error?: string }) {
  const numericError = type === "number" && value.trim() && Number(value) < 0
    ? `${label || "Value"} cannot be negative.`
    : "";
  const effectiveError = error || numericError;
  return (
    <div className={`spaw-field-block${effectiveError ? " spaw-input-error" : ""}`}>
      {label ? <label className="spaw-label">{label} {required ? <span className="spaw-req">*</span> : null}{small ? <small>{small}</small> : null}</label> : null}
      <input type={type} min={type === "number" ? "0" : undefined} className={`spaw-input${effectiveError ? " is-invalid" : ""}`} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
      <FieldError message={effectiveError} />
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <div className="spaw-field-error">{message}</div> : null;
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="spaw-check-row">
      <label className="spaw-checkbox"><input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} /><span /> {label}</label>
    </div>
  );
}

type NominatimAddressResult = {
  display_name?: string;
  lat?: string;
  lon?: string;
  addresstype?: string;
  type?: string;
  address?: {
    house_number?: string;
    road?: string;
    pedestrian?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state?: string;
    province?: string;
    postcode?: string;
    country?: string;
  };
};

const countryCodeAliases: Record<string, string> = {
  australia: "au",
  au: "au",
  canada: "ca",
  ca: "ca",
  india: "in",
  in: "in",
  "united arab emirates": "ae",
  uae: "ae",
  ae: "ae",
  "united kingdom": "gb",
  uk: "gb",
  gb: "gb",
  england: "gb",
  "united states": "us",
  "united states of america": "us",
  usa: "us",
  us: "us",
};

const usStateCodes: Record<string, string> = {
  alabama: "al",
  alaska: "ak",
  arizona: "az",
  arkansas: "ar",
  california: "ca",
  colorado: "co",
  connecticut: "ct",
  delaware: "de",
  florida: "fl",
  georgia: "ga",
  hawaii: "hi",
  idaho: "id",
  illinois: "il",
  indiana: "in",
  iowa: "ia",
  kansas: "ks",
  kentucky: "ky",
  louisiana: "la",
  maine: "me",
  maryland: "md",
  massachusetts: "ma",
  michigan: "mi",
  minnesota: "mn",
  mississippi: "ms",
  missouri: "mo",
  montana: "mt",
  nebraska: "ne",
  nevada: "nv",
  "new hampshire": "nh",
  "new jersey": "nj",
  "new mexico": "nm",
  "new york": "ny",
  "north carolina": "nc",
  "north dakota": "nd",
  ohio: "oh",
  oklahoma: "ok",
  oregon: "or",
  pennsylvania: "pa",
  "rhode island": "ri",
  "south carolina": "sc",
  "south dakota": "sd",
  tennessee: "tn",
  texas: "tx",
  utah: "ut",
  vermont: "vt",
  virginia: "va",
  washington: "wa",
  "west virginia": "wv",
  wisconsin: "wi",
  wyoming: "wy",
  dc: "dc",
  "district of columbia": "dc",
};

type ZippopotamCityResponse = {
  places?: Array<{
    "post code"?: string;
    "place name"?: string;
    state?: string;
    "state abbreviation"?: string;
  }>;
};

function getCountryCode(country: string) {
  const normalized = country.trim().toLowerCase();
  if (/^[a-z]{2}$/i.test(normalized)) {
    return normalized;
  }

  return countryCodeAliases[normalized] || "";
}

function getUsStateCode(state: string) {
  const normalized = state.trim().toLowerCase();
  if (/^[a-z]{2}$/i.test(normalized)) {
    return normalized;
  }

  return usStateCodes[normalized] || "";
}

function normalizeAddressQuery(query: string) {
  return query
    .trim()
    .replace(/\bmechigan\b/gi, "Michigan")
    .replace(/\bmichagan\b/gi, "Michigan");
}

async function lookupCityPostalCode(city: string, state: string, country: string, signal: AbortSignal) {
  if (getCountryCode(country) !== "us") {
    return "";
  }

  const cleanCity = city.trim();
  const stateCode = getUsStateCode(state);

  if (!cleanCity || !stateCode) {
    return "";
  }

  const url = `https://api.zippopotam.us/us/${encodeURIComponent(stateCode)}/${encodeURIComponent(cleanCity)}`;
  const response = await fetch(url, { headers: { Accept: "application/json" }, signal });

  if (!response.ok) {
    return "";
  }

  const data = (await response.json()) as ZippopotamCityResponse;
  const matchingPlace = data.places?.find((place) => place["place name"]?.toLowerCase() === cleanCity.toLowerCase());
  const firstZip = matchingPlace?.["post code"] || data.places?.[0]?.["post code"] || "";

  return firstZip.trim();
}

async function searchAddressSuggestions(query: string, country: string, signal: AbortSignal): Promise<AddressSuggestion[]> {
  const url = new URL(import.meta.env.VITE_ADDRESS_SEARCH_URL || "https://nominatim.openstreetmap.org/search");
  const countryCode = getCountryCode(country);
  const normalizedQuery = normalizeAddressQuery(query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "10");
  url.searchParams.set("q", normalizedQuery);

  if (countryCode) {
    url.searchParams.set("countrycodes", countryCode);
  }

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    return [];
  }

  const results = (await response.json()) as NominatimAddressResult[];
  return results.map(mapAddressSuggestion).filter((item): item is AddressSuggestion => Boolean(item));
}

function mapAddressSuggestion(result: NominatimAddressResult): AddressSuggestion | null {
  if (!result.display_name) {
    return null;
  }

  const address = result.address || {};
  const city = address.city || address.town || address.village || address.municipality || "";
  const street = [
    address.house_number,
    address.road || address.pedestrian || address.neighbourhood || address.suburb,
  ].filter(Boolean).join(" ");
  const hasSpecificLocation = Boolean(city || street || address.postcode || address.suburb || address.neighbourhood);

  if (!hasSpecificLocation) {
    return null;
  }

  const location = [
    address.house_number,
    address.road || address.pedestrian || address.neighbourhood || address.suburb,
  ].filter(Boolean).join(" ");

  return {
    displayName: result.display_name,
    location: location || result.display_name,
    city,
    state: address.state || address.province || "",
    zip: address.postcode || "",
    country: address.country || "",
    latitude: result.lat || "",
    longitude: result.lon || "",
  };
}
