import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../useAuth";
import "../Css/AuthPage.css";

function AuthIcon({ name }) {
  if (name === "eye") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" />
        <circle cx="12" cy="12" r="2.8" />
      </svg>
    );
  }

  if (name === "check") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3 5.5 6v5c0 4.2 2.6 7.8 6.5 9.5 3.9-1.7 6.5-5.3 6.5-9.5V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const [isFalling, setIsFalling] = useState(false);
  const [pendingMode, setPendingMode] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { register, login, sessionError } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  function startModeSwitch() {
    const nextMode = isRegister ? "login" : "register";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      navigate(`/${nextMode}`);
      return;
    }

    setPendingMode(nextMode);
    setIsFalling(true);
  }

  function finishModeSwitch(event) {
    if (event.propertyName !== "height" || !isFalling || !pendingMode) {
      return;
    }

    const nextMode = pendingMode;
    setPendingMode(null);
    setIsFalling(false);
    navigate(`/${nextMode}`);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");

    const formData = new FormData(event.currentTarget);
    if (
      isRegister &&
      formData.get("password") !== formData.get("confirmPassword")
    ) {
      setNotice("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    const credentials = {
      email: formData.get("email"),
      password: formData.get("password"),
    };

    try {
      const user = isRegister
        ? await register({ ...credentials, name: formData.get("name") })
        : await login({
            ...credentials,
            rememberMe: formData.get("rememberMe") === "on",
          });
      const destination =
        location.state?.from ||
        (user.role === "admin" ? "/admin" : "/dashboard");
      navigate(destination, { replace: true });
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="eb-auth">
      <section className="eb-auth-aside">
        <Link to="/" className="eb-auth-brand">
          <img
            src="/logo.png"
            alt="Richson EduBridge — Your Education. Simplified."
          />
        </Link>

        <div
          className={`eb-auth-mobile-switch ${isFalling ? "is-falling" : ""}`}
          onTransitionEnd={finishModeSwitch}
        >
          <h2>{isRegister ? "Welcome back!" : "Hello, Welcome!"}</h2>
          <p>
            {isRegister ? "Already have an account?" : "Don’t have an account?"}
          </p>
          <button onClick={startModeSwitch} type="button">
            {isRegister ? "Login" : "Register"}
          </button>
        </div>

        <div className="eb-auth-intro">
          <span className="eb-auth-kicker">YOUR STUDENT SERVICES HUB</span>
          <h1>
            Your next step,
            <br />
            <span>made simpler.</span>
          </h1>
          <p>
            Access the educational services you need and keep every request
            organized in one place.
          </p>
        </div>

        <ul className="eb-auth-benefits">
          <li>
            <span className="eb-auth-check">
              <AuthIcon name="check" />
            </span>
            JAMB, NIN and student services
          </li>
          <li>
            <span className="eb-auth-check">
              <AuthIcon name="check" />
            </span>
            Request updates in your dashboard
          </li>
          <li>
            <span className="eb-auth-check">
              <AuthIcon name="check" />
            </span>
            Support when you need it
          </li>
        </ul>

        <div className="eb-auth-aside-footer">
          <span className="eb-auth-footer-dot" />
          <span>A CodeByRichson product</span>
        </div>
      </section>

      <section className="eb-auth-content">
        <div className="eb-auth-top">
          <Link to="/" className="eb-auth-home">
            <span aria-hidden="true">←</span> Back to home
          </Link>
        </div>

        <div className="eb-auth-form-wrap">
          <span className="eb-auth-label">STUDENT ACCOUNT</span>
          <h2>
            <span className="eb-auth-title-default">
              {isRegister ? "Create your account" : "Welcome back"}
            </span>
            <span className="eb-auth-title-mobile">
              {isRegister ? "Create your account" : "Sign in to your account"}
            </span>
          </h2>
          <p className="eb-auth-description">
            {isRegister
              ? "Sign up to access and track your educational services."
              : "Sign in to continue to your EduBridge dashboard."}
          </p>

          <form className="eb-auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <div className="eb-auth-field">
                <label htmlFor="full-name">Full name</label>
                <input
                  autoComplete="name"
                  id="full-name"
                  name="name"
                  placeholder="Enter your full name"
                  required
                />
              </div>
            )}

            <div className="eb-auth-field">
              <label htmlFor="email">Email address</label>
              <input
                autoComplete="email"
                id="email"
                name="email"
                placeholder="you@example.com"
                required
                type="email"
              />
            </div>

            <div className="eb-auth-field">
              <label htmlFor="password">Password</label>
              <div className="eb-auth-password">
                <input
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  id="password"
                  minLength={8}
                  name="password"
                  placeholder="At least 8 characters"
                  required
                  type={passwordVisible ? "text" : "password"}
                />
                <button
                  aria-label={passwordVisible ? "Hide password" : "Show password"}
                  className="eb-auth-show-password"
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  type="button"
                >
                  <AuthIcon name="eye" />
                </button>
              </div>
            </div>

            {isRegister && (
              <div className="eb-auth-field">
                <label htmlFor="confirm-password">Confirm password</label>
                <input
                  autoComplete="new-password"
                  id="confirm-password"
                  minLength={8}
                  name="confirmPassword"
                  placeholder="Enter your password again"
                  required
                  type="password"
                />
              </div>
            )}

            {!isRegister && (
              <div className="eb-auth-login-options">
                <label className="eb-auth-remember">
                  <input name="rememberMe" type="checkbox" />
                  <span>Remember me</span>
                </label>
                <Link className="eb-auth-forgot" to="/forgot-password">
                  Forgot password?
                </Link>
              </div>
            )}

            <button className="eb-auth-submit" disabled={submitting} type="submit">
              {submitting
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}
              <span aria-hidden="true">→</span>
            </button>
          </form>

          {(notice || sessionError || location.state?.message) && (
            <p className="eb-auth-notice" role="status">
              {notice || location.state?.message || sessionError}
            </p>
          )}

          <p className="eb-auth-switch">
            {isRegister ? "Already have an account?" : "New to EduBridge?"}{" "}
            <Link to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>

          <div className="eb-auth-security">
            <AuthIcon name="secure" />
            <span>Your details are only used to support your account.</span>
          </div>
        </div>

        <p className="eb-auth-copyright">
          © Richson EduBridge
        </p>
      </section>
    </main>
  );
}
