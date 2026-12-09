
import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000",

  timeout: 240000,
});

const TRACKED_MODULES = new Set([
  "resume",
  "coding",
  "interview",
  "learning",
  "company",
  "aptitude",
  "orchestrator",
]);

// ==================================================
// REQUEST INTERCEPTOR
// ==================================================

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const path = config.url || "";

  if (path.startsWith("/orchestrator/")) {
    config.timeout = 900000;
  } else if (path === "/run-code") {
    config.timeout = 35000;
  } else if (
    path.startsWith("/auth/") ||
    path.startsWith("/dashboard/")
  ) {
    config.timeout = 15000;
  }

  return config;
});

// ==================================================
// PROGRESS TRACKING
// ==================================================

function shouldTrackProgress(response) {
  const path = response.config.url || "";

  const method = response.config.method?.toLowerCase();

  const module = path.split("/")[1];

  const data = response.data;

  if (method !== "post") {
    return false;
  }

  if (!TRACKED_MODULES.has(module)) {
    return false;
  }

  if (!data || data.error || data.success === false) {
    return false;
  }

  if (module === "resume") {
    return (
      path === "/resume/analyze" &&
      data.success === true &&
      typeof data.report === "string" &&
      data.report.trim().length > 0
    );
  }

  if (module === "orchestrator") {
    return (
      path === "/orchestrator/run" &&
      Number.isInteger(data.metadata?.successful_agents) &&
      data.metadata.successful_agents > 0
    );
  }

  return Object.values(data).some(
    (value) =>
      typeof value === "string" &&
      value.trim().length > 0
  );
}

// ==================================================
// RESPONSE INTERCEPTOR
// ==================================================

api.interceptors.response.use(
  (response) => {
    if (shouldTrackProgress(response)) {
      const path = response.config.url || "";

      const module = path.split("/")[1];

      const currentToken = localStorage.getItem("token");

      const requestToken =
        response.config.headers?.Authorization;

      if (
        currentToken &&
        requestToken === `Bearer ${currentToken}`
      ) {
        api
          .post("/dashboard/progress", { module })
          .catch(() => {
            console.warn(
              "Dashboard progress could not be saved."
            );
          });
      }
    }

    return response;
  },

  (error) => {
    const status = error.response?.status;

    const path = error.config?.url || "";

    const currentToken = localStorage.getItem("token");

    const requestToken =
      error.config?.headers?.Authorization;

    if (
      status === 401 &&
      !path.startsWith("/auth/") &&
      currentToken &&
      requestToken === `Bearer ${currentToken}`
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("name");

      sessionStorage.setItem(
        "auth_message",
        "Your session has expired. Please sign in again."
      );

      window.location.assign("/");
    }

    return Promise.reject(error);
  }
);

export default api;