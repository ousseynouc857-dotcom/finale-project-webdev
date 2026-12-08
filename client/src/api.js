// Every call to the backend goes through this file (Lecture 12, section 24).
// The access token lives in memory only, never in localStorage.
// The refresh token is an httpOnly cookie that JavaScript cannot read.

let accessToken = null;

export function setAccessToken(token) {
  accessToken = token;
}

// Ask for a new access token with the refresh cookie. Returns the user, or null.
// A page reload calls this, so the user stays logged in.
// Each refresh token works only once, so if two calls happen at the same time
// (StrictMode runs effects twice), they share one request.
let refreshing = null;

export function refresh() {
  if (!refreshing) refreshing = doRefresh().finally(() => { refreshing = null; });
  return refreshing;
}

async function doRefresh() {
  try {
    const res = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
    if (!res.ok) {
      accessToken = null;
      return null;
    }
    const data = await res.json();
    accessToken = data.token;
    return data.user;
  } catch {
    return null;
  }
}

// fetch + JSON + Authorization header. If the token expired (401), refresh once and retry.
export async function apiFetch(path, { method = "GET", body } = {}) {
  const send = () =>
    fetch(path, {
      method,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  let res = await send();
  if (res.status === 401 && accessToken && (await refresh())) {
    res = await send();
  }
  return res;
}

// Read the API's error shape: { error: { message, details } }
export async function readError(res) {
  try {
    const data = await res.json();
    return { message: data.error?.message ?? `HTTP ${res.status}`, details: data.error?.details ?? {} };
  } catch {
    return { message: `HTTP ${res.status}`, details: {} };
  }
}
