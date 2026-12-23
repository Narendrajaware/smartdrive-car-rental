import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, BadgeCheck, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { useAuth } from "../state/AuthContext";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { signIn, signUp, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isRegister = mode === "register";
  const state = location.state as { from?: string; message?: string } | null;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate(user.role === "admin" ? "/admin" : "/dashboard", { replace: true });
  }, [user, navigate]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) await signUp(name, email, password);
      else await signIn(email, password);
      const defaultDestination = localStorage.getItem("smartdrive_role") === "admin"
        ? "/admin"
        : "/dashboard";
      navigate(state?.from || defaultDestination, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We couldn't complete that request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div
        className="auth-image-panel"
        style={{
          backgroundImage: "url('/static/cars/fortuner.jpg')",
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      >
        <div className="auth-image-shade" />
        <div className="auth-image-brand"><span className="brand-mark"><KeyRound size={20} /></span> SMARTDRIVE</div>
        <div className="auth-image-copy"><p className="eyebrow">THE ROAD IS YOURS</p><h2>Take the scenic<br />route.</h2><p>Find the car that turns “someday” into “let’s go.”</p></div>
        <span className="auth-image-note"><ShieldCheck size={14} /> Your next drive, made simple</span>
      </div>
      <div className="auth-form-panel">
        <div className="auth-form-wrap">
          <p className="eyebrow">{isRegister ? "JOIN SMARTDRIVE" : "WELCOME BACK"}</p>
          <h1>{isRegister ? "Create your account" : "Good to see you."}</h1>
          <p className="auth-subtitle">{isRegister ? "Set up your account and your next drive is just around the corner." : "Log in to pick up where you left off."}</p>
          {state?.message && <div className="inline-notice"><BadgeCheck size={16} />{state.message}</div>}
          <form onSubmit={(event) => void submit(event)} className="auth-form">
            {isRegister && <label>Your name<input autoComplete="name" required minLength={1} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we call you?" /></label>}
            <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label>Password
              <span className="password-wrap">
                <input type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? "At least 8 characters" : "Your password"} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="button button-dark button-full" disabled={loading}>
              {loading ? "One moment..." : isRegister ? <>Create account <ArrowRight size={17} /></> : <>Log in <ArrowRight size={17} /></>}
            </button>
          </form>
          <p className="auth-switch">{isRegister ? "Already have an account?" : "New to SmartDrive?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create account"}</Link></p>
          <div className="auth-security"><ShieldCheck size={16} /><span>Your information is protected and secure.</span></div>
        </div>
      </div>
    </main>
  );
}
