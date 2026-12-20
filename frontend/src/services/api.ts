import axios, { type AxiosRequestConfig, type AxiosResponse } from "axios";

const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = configuredApiUrl || (import.meta.env.DEV ? "http://localhost:8000" : "");
export const api = axios.create({ baseURL: apiBaseUrl.replace(/\/+$/, "") });
const getCache = new Map<string, { expiresAt: number; response: AxiosResponse }>();
const inFlightGets = new Map<string, Promise<AxiosResponse>>();
const originalGet = api.get.bind(api);
let cacheGeneration = 0;
const cacheDurationMs = 30_000;

function cacheKey(url: string, config?: AxiosRequestConfig) {
  return `${localStorage.getItem("mec_token") || ""}:${url}:${JSON.stringify(config?.params || {})}`;
}

export function clearGetCache() {
  cacheGeneration += 1;
  getCache.clear();
  inFlightGets.clear();
}

export function getFresh<T = any>(url: string, config?: AxiosRequestConfig) {
  return originalGet<T>(url, config);
}

api.get = ((url: string, config?: AxiosRequestConfig) => {
  if (config?.responseType === "blob") return originalGet(url, config);
  const key = cacheKey(url, config);
  const cached = getCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve({ ...cached.response, config: config || cached.response.config });
  }
  if (cached) getCache.delete(key);
  if (config?.signal) return originalGet(url, config);

  const existing = inFlightGets.get(key);
  if (existing) return existing;

  const generation = cacheGeneration;
  const request = originalGet(url, config);
  inFlightGets.set(key, request);
  request.then(
    (response) => {
      if (generation === cacheGeneration) {
        if (getCache.size >= 200) {
          const oldestKey = getCache.keys().next().value;
          if (oldestKey) getCache.delete(oldestKey);
        }
        getCache.set(key, { response, expiresAt: Date.now() + cacheDurationMs });
      }
      if (inFlightGets.get(key) === request) inFlightGets.delete(key);
    },
    () => {
      if (inFlightGets.get(key) === request) inFlightGets.delete(key);
    },
  );
  return request;
}) as typeof api.get;

api.interceptors.request.use((config) => {
  if (import.meta.env.PROD && !configuredApiUrl) {
    return Promise.reject(new Error(
      "VITE_API_BASE_URL is missing. Set it in Vercel to your Render API origin, then redeploy.",
    ));
  }
  const token = localStorage.getItem("mec_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.config.method && !["get", "head", "options"].includes(response.config.method.toLowerCase())) {
      clearGetCache();
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      clearGetCache();
      localStorage.removeItem("mec_token");
      localStorage.removeItem("mec_user");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  },
);
