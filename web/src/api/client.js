const API_URL = import.meta.env.VITE_API_URL 
async function parseErrorDetail(response) {
  try {
    const data = await response.json();
    return data.detail || data.title || "Prišlo je do napake.";
  } catch {
    return "Prišlo je do napake.";
  }
}

export async function apiGet(path, { token } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
  return response.json();
}

export async function apiPostJson(path, body, { token } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
  return response.json();
}

// Za absolutne URL-je (npr. route_description_url, ki kaže na /static/...),
// ne na naše JSON API poti.
export async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Opisa ni bilo mogoče naložiti.");
  }
  return response.text();
}

export async function apiPostForm(path, formBody) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formBody,
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
  return response.json();
}

export async function apiPutJson(path, body, { token } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
  return response.json();
}

// Za POST klice brez telesa, ki vrnejo 204 No Content (npr. like).
export async function apiPostNoContent(path, { token } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
}

export async function apiDelete(path, { token } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "DELETE",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
}

// Za nalaganje slik (multipart/form-data) - brskalnik sam nastavi pravilen
// Content-Type z mejo (boundary), zato ga ne podajamo ročno.
export async function apiSendFormData(path, formData, { token, method = "POST" } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });
  if (!response.ok) {
    throw new Error(await parseErrorDetail(response));
  }
  return response.json();
}
