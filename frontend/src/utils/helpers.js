
import DOMPurify from "dompurify";

// ==================================================
// SAFE AI HTML RENDERING
// ==================================================

export function cleanHtml(html) {
  if (typeof html !== "string") {
    return "";
  }

  return DOMPurify.sanitize(html, {
    USE_PROFILES: {
      html: true,
    },

    FORBID_TAGS: [
      "script",
      "style",
      "iframe",
      "object",
      "embed",
      "form",
      "input",
      "button",
      "textarea",
      "select",
      "img",
      "video",
      "audio",
      "link",
      "meta",
    ],

    FORBID_ATTR: [
      "style",
      "srcdoc",
    ],

    ALLOW_DATA_ATTR: false,
  });
}

// ==================================================
// API ERROR FORMATTING
// ==================================================

export function errorMessage(error) {
  if (!error) {
    return "Something went wrong. Please try again.";
  }

  if (
    error.code === "ECONNABORTED" ||
    error.code === "ETIMEDOUT"
  ) {
    return (
      "The request took too long to complete. " +
      "Please try again."
    );
  }

  if (error.code === "ERR_CANCELED") {
    return "The request was cancelled.";
  }

  if (error.response) {
    const status = error.response.status;

    const detail = error.response.data?.detail;

    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map(
          (item) =>
            item.msg || "Invalid input"
        )
        .join(". ");
    }

    switch (status) {
      case 400:
        return "Invalid request. Please check your input.";

      case 401:
        return "Authentication failed. Please sign in again.";

      case 403:
        return "You do not have permission for this action.";

      case 404:
        return "The requested resource was not found.";

      case 413:
        return "The uploaded file is too large.";

      case 422:
        return "Please check the entered information.";

      case 429:
        return "Too many requests. Please try again later.";

      case 500:
        return "An internal server error occurred.";

      case 502:
        return "The AI service returned an invalid response.";

      case 503:
        return "The service is temporarily unavailable.";

      case 504:
        return "The service took too long to respond.";

      default:
        return `Server error (${status}). Please try again.`;
    }
  }

  if (error.request || error.code === "ERR_NETWORK") {
    return (
      "Unable to connect to the backend. " +
      "Check whether the backend is running " +
      "and try again."
    );
  }

  return "Something went wrong. Please try again.";
}

// ==================================================
// AUTHENTICATION HELPERS
// ==================================================

export function saveLogin(token, name) {
  localStorage.setItem("token", token);
  localStorage.setItem("name", name || "");
}

export function isLoggedIn() {
  return Boolean(localStorage.getItem("token"));
}

export function userName() {
  return localStorage.getItem("name") || "";
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("name");
  sessionStorage.removeItem("auth_message");
}

export function consumeAuthMessage() {
  const message =
    sessionStorage.getItem("auth_message") || "";

  sessionStorage.removeItem("auth_message");

  return message;
}
