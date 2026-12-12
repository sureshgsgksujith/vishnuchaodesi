import axios from "axios";
import { env } from "../../app/config/env";
import {
  getCustomerToken,
  isCustomerTokenExpired,
  redirectToCustomerHomeAfterSessionPopup,
} from "../../features/auth/utils/customerSession";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || env.apiBaseUrl,
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const token = getCustomerToken();

  if (token && isCustomerTokenExpired(token)) {
    redirectToCustomerHomeAfterSessionPopup();
    return Promise.reject(new Error("Customer session expired."));
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      redirectToCustomerHomeAfterSessionPopup();
    }

    // Rate limited: reads are safe to repeat, so wait and retry a couple of times.
    const config = axios.isAxiosError(error)
      ? (error.config as (typeof error.config & { __rateLimitRetries?: number }) | undefined)
      : undefined;
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 429 &&
      config &&
      (config.method ?? "get").toLowerCase() === "get" &&
      (config.__rateLimitRetries ?? 0) < 2
    ) {
      config.__rateLimitRetries = (config.__rateLimitRetries ?? 0) + 1;
      const retryAfterSeconds = Number(error.response.headers?.["retry-after"]);
      const delay = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
        ? Math.min(retryAfterSeconds * 1000, 10000)
        : 1500 * config.__rateLimitRetries;
      return new Promise((resolve) => window.setTimeout(resolve, delay)).then(() => apiClient.request(config));
    }

    return Promise.reject(error);
  },
);
