const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

/**
 * Validate form via Content Gatekeeper (Agent A)
 */
export async function validateForm(payload) {
  const res = await fetch(`${BASE_URL}/cases/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

/**
 * Submit a new case (validate + dispatch to Slack)
 */
export async function createCase(payload) {
  const res = await fetch(`${BASE_URL}/cases`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

/**
 * List all cases, optionally filtered by status
 */
export async function listCases(status = "") {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const res = await fetch(`${BASE_URL}/cases${query}`);
  return res.json();
}

/**
 * Get a single case by ID
 */
export async function getCase(id) {
  const res = await fetch(`${BASE_URL}/cases/${id}`);
  return res.json();
}

/**
 * Get Slack thread messages and Thread Analyst classification
 */
export async function getCaseThread(id) {
  const res = await fetch(`${BASE_URL}/cases/${id}/thread`);
  return res.json();
}

/**
 * Manually update case status
 */
export async function updateCaseStatus(id, status) {
  const res = await fetch(`${BASE_URL}/cases/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  return res.json();
}

/**
 * Get global SLA settings
 */
export async function getSettings() {
  const res = await fetch(`${BASE_URL}/settings`);
  return res.json();
}

/**
 * Update SLA settings
 */
export async function updateSettings(payload) {
  const res = await fetch(`${BASE_URL}/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}
