import { Route, Routes } from "react-router-dom";

import Navbar from "./components/Navbar.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MountainDetailPage from "./pages/MountainDetailPage.jsx";
import RouteDetailPage from "./pages/RouteDetailPage.jsx";
import RoutesPage from "./pages/RoutesPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";

export default function App() {
  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-[url('/images/mountain-bg.webp')] bg-cover bg-center"
      />
      <div aria-hidden="true" className="fixed inset-0 -z-10 bg-black/35" />
      <div className="flex min-h-full flex-col">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/mountains/:mountainId" element={<MountainDetailPage />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/routes/:routeId" element={<RouteDetailPage />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
