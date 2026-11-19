import { Route, Routes } from "react-router-dom";

import Navbar from "./components/Navbar.jsx";
import AdminMountainFormPage from "./pages/AdminMountainFormPage.jsx";
import AdminMountainsPage from "./pages/AdminMountainsPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import AdminRoutesPage from "./pages/AdminRoutesPage.jsx";
import AdminUnverifiedRoutesPage from "./pages/AdminUnverifiedRoutesPage.jsx";
import AdminUserDetailPage from "./pages/AdminUserDetailPage.jsx";
import AdminUsersPage from "./pages/AdminUsersPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LikedRoutesPage from "./pages/LikedRoutesPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MountainDetailPage from "./pages/MountainDetailPage.jsx";
import MyRoutesPage from "./pages/MyRoutesPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import RouteDetailPage from "./pages/RouteDetailPage.jsx";
import RouteFormPage from "./pages/RouteFormPage.jsx";
import RoutesPage from "./pages/RoutesPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";

export default function App() {
  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-[url('/images/mountain-bg.webp')] bg-cover bg-center"
      />
      <div aria-hidden="true" className="fixed inset-0 -z-10 bg-ink/45" />
      <div className="flex min-h-full flex-col">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/mountains/:mountainId" element={<MountainDetailPage />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/routes/new" element={<RouteFormPage />} />
            <Route path="/routes/:routeId" element={<RouteDetailPage />} />
            <Route path="/routes/:routeId/edit" element={<RouteFormPage />} />
            <Route path="/my-routes" element={<MyRoutesPage />} />
            <Route path="/liked-routes" element={<LikedRoutesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/unverified" element={<AdminUnverifiedRoutesPage />} />
            <Route path="/admin/routes" element={<AdminRoutesPage />} />
            <Route path="/admin/mountains" element={<AdminMountainsPage />} />
            <Route path="/admin/mountains/new" element={<AdminMountainFormPage />} />
            <Route path="/admin/mountains/:mountainId/edit" element={<AdminMountainFormPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/users/:userId" element={<AdminUserDetailPage />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
