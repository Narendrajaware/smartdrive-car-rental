import { Link } from "react-router-dom";
import { CarFront } from "lucide-react";

export function Footer() {
  return (
    <footer className="site-footer">
      <Link to="/" className="brand footer-brand">
        <span className="brand-mark"><CarFront size={18} /></span>
        <span>smart<span>drive</span></span>
      </Link>
      <span>Good drives, great days.</span>
      <span>© {new Date().getFullYear()} SmartDrive</span>
    </footer>
  );
}
