import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await signup({ username, email, password });
      navigate("/");
    } catch (err) {
      setError(err.message || "Registracija ni uspela.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-xl bg-white p-6 shadow-sm">
      <h1 className="text-3xl font-extrabold tracking-tight text-alpine-900">Registracija</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="username" className="block text-sm font-medium text-alpine-700">
            Uporabniško ime
          </label>
          <input
            id="username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full rounded-md border border-alpine-200 px-3 py-2 focus:border-alpine-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-alpine-700">
            E-poštni naslov
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-alpine-200 px-3 py-2 focus:border-alpine-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-alpine-700">
            Geslo
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-alpine-200 px-3 py-2 focus:border-alpine-500 focus:outline-none"
          />
        </div>

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-md bg-alpine-700 px-4 py-2 font-medium text-white hover:bg-alpine-600 disabled:opacity-60"
        >
          {isSubmitting ? "Ustvarjanje računa..." : "Registracija"}
        </button>
      </form>

      <p className="mt-6 text-sm text-alpine-500">
        Že imaš račun?{" "}
        <Link to="/login" className="font-medium text-alpine-700 hover:underline">
          Prijavi se
        </Link>
      </p>
      </div>
    </div>
  );
}
