import { Link, useLocation, useNavigate } from "react-router-dom";
import { Backpack, Compass, Heart, LogOut, Mountain, Plus, User as UserIcon } from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";

function NavLink({ to, icon: Icon, active, children }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
        active ? "bg-accent text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      {Icon && <Icon size={16} strokeWidth={1.75} />}
      {children}
    </Link>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="bg-ink">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-wide text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
            <Mountain size={18} strokeWidth={2} />
          </span>
          Alpinisti
        </Link>

        <div className="flex items-center gap-1.5 text-sm">
          <NavLink to="/routes" icon={Compass} active={location.pathname === "/routes"}>
            Vse poti
          </NavLink>

          {user ? (
            <>
              <NavLink to="/my-routes" icon={Backpack} active={location.pathname === "/my-routes"}>
                Moje poti
              </NavLink>
              <NavLink to="/liked-routes" icon={Heart} active={location.pathname === "/liked-routes"}>
                Priljubljene
              </NavLink>
              <Link
                to="/routes/new"
                className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 font-medium text-white transition hover:-translate-y-0.5 hover:bg-accent-700"
              >
                <Plus size={16} strokeWidth={2} />
                Dodaj pot
              </Link>

              <div className="group relative ml-1">
                <span className="flex cursor-default items-center gap-1.5 rounded-lg px-3 py-2 text-white/80">
                  <UserIcon size={16} strokeWidth={1.75} />
                  {user.username}
                </span>
                <div className="invisible absolute right-0 top-full z-20 w-44 rounded-lg border border-ink/10 bg-white py-1 text-ink opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100">
                  <Link to="/profile" className="block px-4 py-2 text-sm hover:bg-mist/50">
                    Odpri profil
                  </Link>
                  {user.role === "admin" && (
                    <Link to="/admin" className="block px-4 py-2 text-sm hover:bg-mist/50">
                      Administracija
                    </Link>
                  )}
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut size={16} strokeWidth={1.75} />
                Odjava
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                Prijava
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-accent px-3 py-2 font-medium text-white transition hover:-translate-y-0.5 hover:bg-accent-700"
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
