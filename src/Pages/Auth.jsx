import { useState } from "react";
import "./Auth.css";

/* ---------- Small icons ---------- */
const EyeIcon = ({ off }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
);

const BackIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

/* ---------- Reusable password field with show/hide ---------- */
function PasswordField({ id, label, value, onChange, autoComplete, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className="au-field">
      <label htmlFor={id}>{label}</label>
      <div className="au-input-wrap">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          minLength={6}
        />
        <button
          type="button"
          className="au-eye"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
        >
          <EyeIcon off={show} />
        </button>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <a href="/" className="au-logo">
      <span className="au-logo-mark">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 17c3-6 15-6 18 0" />
          <path d="M6 17v-4M12 17V9M18 17v-4" />
        </svg>
      </span>
      <span className="au-logo-text">
        Edu<span>Bridge</span>
      </span>
    </a>
  );
}

/* ---------- Page ----------
   Props:
   - initialMode: "login" | "register" (default "login")
   - onLogin({ email, password })    -> call your API here
   - onRegister({ fullName, email, phone, password })
*/
export default function Auth({ initialMode = "login", onLogin, onRegister }) {
  const [mode, setMode] = useState(initialMode);
  const isRegister = mode === "register";

  const [login, setLogin] = useState({ email: "", password: "" });
  const [reg, setReg] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    agree: false,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const switchTo = (m) => {
    setError("");
    setMode(m);
  };

  const submitLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (onLogin) await onLogin({ email: login.email, password: login.password });
      else console.log("Login:", login);
    } catch (err) {
      setError(err?.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const submitRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (reg.password !== reg.confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!reg.agree) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }
    setLoading(true);
    try {
      const { fullName, email, phone, password } = reg;
      if (onRegister) await onRegister({ fullName, email, phone, password });
      else console.log("Register:", { fullName, email, phone });
    } catch (err) {
      setError(err?.message || "Unable to create your account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="au-page">
      <div className={`au-card ${isRegister ? "is-register" : "is-login"}`}>
        {/* ----- Overlay / switch panel ----- */}
        <aside className="au-overlay">
          <div className="au-overlay-inner">
            <div className={`au-overlay-text ${!isRegister ? "is-active" : ""}`}>
              <h2>Hello, Welcome!</h2>
              <p>Don’t have an account?</p>
              <button
                type="button"
                className="au-ghost-btn"
                onClick={() => switchTo("register")}
                tabIndex={isRegister ? -1 : 0}
              >
                Register
              </button>
            </div>
            <div className={`au-overlay-text ${isRegister ? "is-active" : ""}`}>
              <h2>Welcome Back!</h2>
              <p>Already have an account?</p>
              <button
                type="button"
                className="au-ghost-btn"
                onClick={() => switchTo("login")}
                tabIndex={isRegister ? 0 : -1}
              >
                Login
              </button>
            </div>
          </div>
        </aside>

        {/* ----- Login form ----- */}
        <section className="au-form-panel au-form-login" aria-hidden={isRegister}>
          <form onSubmit={submitLogin} className="au-form">
            <a href="/" className="au-back">
              <BackIcon /> Back to home
            </a>
            <Logo />
            <h1>Sign in to your account</h1>
            <p className="au-sub">Access your EduBridge dashboard.</p>

            <div className="au-field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                value={login.email}
                onChange={(e) => setLogin({ ...login, email: e.target.value })}
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
            </div>

            <PasswordField
              id="login-password"
              label="Password"
              value={login.password}
              onChange={(e) => setLogin({ ...login, password: e.target.value })}
              autoComplete="current-password"
              placeholder="Enter your password"
            />

            <div className="au-row-end">
              <a href="/forgot-password" className="au-text-link">
                Forgot password?
              </a>
            </div>

            {!isRegister && error && (
              <div className="au-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="au-submit" disabled={loading}>
              {loading && !isRegister ? "Signing in…" : "Login"}
            </button>
          </form>
        </section>

        {/* ----- Register form ----- */}
        <section className="au-form-panel au-form-register" aria-hidden={!isRegister}>
          <form onSubmit={submitRegister} className="au-form">
            <a href="/" className="au-back">
              <BackIcon /> Back to home
            </a>
            <Logo />
            <h1>Create your account</h1>
            <p className="au-sub">Join EduBridge and get started in minutes.</p>

            <div className="au-field">
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                type="text"
                value={reg.fullName}
                onChange={(e) => setReg({ ...reg, fullName: e.target.value })}
                autoComplete="name"
                placeholder="Your full name"
                required
              />
            </div>

            <div className="au-two">
              <div className="au-field">
                <label htmlFor="reg-email">Email</label>
                <input
                  id="reg-email"
                  type="email"
                  value={reg.email}
                  onChange={(e) => setReg({ ...reg, email: e.target.value })}
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div className="au-field">
                <label htmlFor="reg-phone">Phone number</label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={reg.phone}
                  onChange={(e) => setReg({ ...reg, phone: e.target.value })}
                  autoComplete="tel"
                  placeholder="080 0000 0000"
                  required
                />
              </div>
            </div>

            <div className="au-two">
              <PasswordField
                id="reg-password"
                label="Password"
                value={reg.password}
                onChange={(e) => setReg({ ...reg, password: e.target.value })}
                autoComplete="new-password"
                placeholder="Min. 6 characters"
              />
              <PasswordField
                id="reg-confirm"
                label="Confirm password"
                value={reg.confirm}
                onChange={(e) => setReg({ ...reg, confirm: e.target.value })}
                autoComplete="new-password"
                placeholder="Repeat password"
              />
            </div>

            <label className="au-check">
              <input
                type="checkbox"
                checked={reg.agree}
                onChange={(e) => setReg({ ...reg, agree: e.target.checked })}
              />
              <span>
                I agree to the <a href="/terms">Terms of Service</a> and{" "}
                <a href="/privacy">Privacy Policy</a>
              </span>
            </label>

            {isRegister && error && (
              <div className="au-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="au-submit" disabled={loading}>
              {loading && isRegister ? "Creating account…" : "Create Account"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}