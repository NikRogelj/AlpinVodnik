import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="bg-alpine-800 text-white">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-lg font-semibold tracking-wide">
          Alpinisti
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link to="/routes" className="hover:underline">
            Vse poti
          </Link>
          {user ? (
            <>
              <span className="text-alpine-100">Pozdravljen, {user.username}</span>
              <button
                onClick={handleLogout}
                className="rounded-md bg-alpine-600 px-3 py-1.5 font-medium hover:bg-alpine-500"
              >
                Odjava
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="rounded-md px-3 py-1.5 hover:bg-alpine-700">
                Prijava
              </Link>
              <Link
                to="/signup"
                className="rounded-md bg-alpine-600 px-3 py-1.5 font-medium hover:bg-alpine-500"
              >
                Registracija
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
