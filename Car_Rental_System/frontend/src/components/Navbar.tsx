import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ArrowRight, CarFront, Menu, ShieldCheck, X } from "lucide-react";
import { useAuth } from "../state/AuthContext";

export function Navbar() {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const logout = () => {
    signOut();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="SmartDrive home">
          <span className="brand-mark"><CarFront size={21} strokeWidth={2.2} /></span>
          <span>smart<span>drive</span></span>
        </Link>
        <button
          type="button"
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`main-navigation${menuOpen ? " is-open" : ""}`}>
          <NavLink to="/" end onClick={() => setMenuOpen(false)}>Discover</NavLink>
          <NavLink to="/vehicles" onClick={() => setMenuOpen(false)}>Our fleet</NavLink>
          {user && (
            <NavLink to={user.role === "admin" ? "/admin" : "/dashboard"} onClick={() => setMenuOpen(false)}>
              {user.role === "admin" ? "Fleet dashboard" : "My bookings"}
            </NavLink>
          )}
        </nav>
        <div className={`header-actions${menuOpen ? " is-open" : ""}`}>
          {user ? (
            <>
              {user.role === "admin" && (
                <Link className="admin-link" to="/admin" onClick={() => setMenuOpen(false)}>
                  <ShieldCheck size={16} /> Admin
                </Link>
              )}
              <span className="user-avatar">{user.email.slice(0, 1).toUpperCase()}</span>
              <button type="button" className="button button-outline button-small" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <Link className="sign-in-link" to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
              <Link className="button button-dark button-small" to="/register" onClick={() => setMenuOpen(false)}>
                Get started <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
