import type { Token, User } from "../types/api";
import { apiGet, apiPostForm, apiPostJson } from "./client";

// Backend uses OAuth2PasswordRequestForm: field is "username" but holds the user's email.
export function login(email: string, password: string): Promise<Token> {
  return apiPostForm<Token>("/users/login", { username: email, password });
}

export function signup(payload: { username: string; email: string; password: string }): Promise<User> {
  return apiPostJson<User>("/users/signup", payload);
}

export function fetchMe(token: string): Promise<User> {
  return apiGet<User>("/users/me", { token });
}
