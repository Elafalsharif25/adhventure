// Small wrapper around fetch(). Every call either returns the data or throws
// an ApiError with a message that can be shown to the parent.
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(method, url, body) {
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your internet connection and try again.", 0);
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || "The request could not be completed.", response.status, data.errors);
  }
  return data;
}

export const api = {
  listChildren: () => request("GET", "/api/children"),
  addChild: (child) => request("POST", "/api/children", child),
  deleteChild: (id) => request("DELETE", `/api/children/${id}`),
  startSession: (childId) => request("POST", "/api/sessions", { childId }),
  submitResult: (sessionId, result, trials) =>
    request("POST", `/api/sessions/${sessionId}/results`, { result, trials }),
  childSessions: (childId) => request("GET", `/api/children/${childId}/sessions`),
};
