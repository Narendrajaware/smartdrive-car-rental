import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AIChatbot } from "./components/AIChatbot";
import { Footer, Navbar } from "./components";
import { useAuth } from "./state/AuthContext";
import AdminDashboard from "./pages/AdminDashboard";
import Bookings from "./pages/Bookings";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Register from "./pages/Register";
import Vehicles from "./pages/Vehicles";

function SiteLayout() {
  return (
    <div className="app-shell min-h-screen bg-[#f5f6f2]">
      <Navbar />
      <Outlet />
      <AIChatbot />
      <Footer />
    </div>
  );
}

function RequireUser({ admin = false }: { admin?: boolean }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (admin && user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="vehicles" element={<Vehicles />} />
        <Route element={<RequireUser />}>
          <Route path="dashboard" element={<Bookings />} />
          <Route path="bookings" element={<Bookings />} />
        </Route>
        <Route element={<RequireUser admin />}>
          <Route path="admin" element={<AdminDashboard />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
