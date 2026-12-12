import axios from "axios";

const codeMessages: Record<string, string> = {
  WARRANTY_NOT_ELIGIBLE:
    "This booking is not eligible for warranty support, or its warranty has already been used or has expired.",
  REVISIT_ALREADY_OPEN: "A warranty request is already open for this booking.",
  REVIEW_EXISTS: "You have already rated this booking.",
  BOOKING_NOT_REVIEWABLE: "This booking can be rated after the service is completed.",
};

/**
 * Turns an API failure into text a customer can act on: the server's own
 * message when it sent one, a known error code, or the given fallback.
 */
export function apiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: unknown; title?: unknown; code?: unknown; errors?: Record<string, unknown> }
      | string
      | undefined;
    if (typeof data === "string" && data.trim() && data.length < 300) return data.trim();
    if (data && typeof data === "object") {
      if (typeof data.message === "string" && data.message.trim()) return data.message.trim();
      if (typeof data.code === "string" && codeMessages[data.code]) return codeMessages[data.code];
      const firstValidation = data.errors
        ? Object.values(data.errors).flat().find((value) => typeof value === "string")
        : undefined;
      if (typeof firstValidation === "string") return firstValidation;
    }
    if (error.response?.status === 429) return "Too many requests right now. Please wait a few seconds and try again.";
    if (error.response?.status === 403) return "You do not have permission to do this.";
    if (error.response?.status === 404) return "This item is no longer available.";
    if (!error.response) return "Network problem. Check your connection and try again.";
    return fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}
