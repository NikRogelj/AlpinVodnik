import { apiGet, apiPostForm, apiPostJson } from "./client.js";

// Backend uses OAuth2PasswordRequestForm: field is "username" but holds the user's email.
export function login(email, password) {
  const form = new URLSearchParams();
  form.set("username", email);
  form.set("password", password);
  return apiPostForm("/users/login", form);
}

export function signup({ username, email, password }) {
  return apiPostJson("/users/signup", { username, email, password });
}

export function fetchMe(token) {
  return apiGet("/users/me", { token });
}
