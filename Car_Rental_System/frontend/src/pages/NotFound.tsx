import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return <main className="not-found"><p className="eyebrow">OFF ROUTE</p><h1>This road ends here.</h1><p>That page isn’t part of this journey.</p><Link className="button button-dark" to="/">Back to SmartDrive <ArrowRight size={17} /></Link></main>;
}
