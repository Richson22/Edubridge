import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { requestPasswordReset, resetPassword } from "../api/auth.js";
import "../Css/AuthPage.css";

export default function PasswordRecoveryPage({ mode }) {
  const isReset = mode === "reset";
  const [searchParams] = useSearchParams();
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");
    setNoticeType("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      if (isReset) {
        const password = formData.get("password");
        if (password !== formData.get("confirmPassword")) {
          setNotice("The passwords do not match.");
          setNoticeType("error");
          return;
        }
        await resetPassword(token, password);
        navigate("/login", {
          replace: true,
          state: { message: "Your password has been updated. Sign in with your new password." },
        });
        return;
      }

      const result = await requestPasswordReset(formData.get("email"));
      setNotice(result.message);
      setNoticeType("success");
    } catch (error) {
      setNotice(error.message);
      setNoticeType("error");
    } finally {
      setSubmitting(false);
    }
  }

  const missingToken = isReset && !token;

  return (
    <main className="eb-auth eb-auth-recovery">
      <section className="eb-auth-aside">
        <Link to="/" className="eb-auth-brand">
          <img
            src="/logo.png"
            alt="Richson EduBridge — Your Education. Simplified."
          />
        </Link>
        <div className="eb-auth-intro">
          <span className="eb-auth-kicker">ACCOUNT SECURITY</span>
          <h1>
            A safer way
            <br />
            <span>back in.</span>
          </h1>
          <p>
            Recover access to your EduBridge account using a secure, one-time
            link sent to your email.
          </p>
        </div>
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
          <span className="eb-auth-label">ACCOUNT RECOVERY</span>
          <h2>{isReset ? "Choose a new password" : "Forgot your password?"}</h2>
          <p className="eb-auth-description">
            {isReset
              ? "Create a new password to secure your account."
              : "Enter the email address linked to your EduBridge account and we’ll send reset instructions if it exists."}
          </p>

          {missingToken ? (
            <p className="eb-auth-notice eb-auth-notice-error" role="alert">
              This reset link is invalid or incomplete. Request a new password reset link.
            </p>
          ) : notice ? (
            <p
              className={`eb-auth-notice ${noticeType === "error" ? "eb-auth-notice-error" : ""}`}
              role={noticeType === "error" ? "alert" : "status"}
            >
              {notice}
            </p>
          ) : null}

          {!missingToken && (
            <form className="eb-auth-form" onSubmit={handleSubmit}>
              {isReset ? (
                <>
                  <div className="eb-auth-field">
                    <label htmlFor="new-password">New password</label>
                    <input
                      autoComplete="new-password"
                      id="new-password"
                      maxLength={72}
                      minLength={8}
                      name="password"
                      placeholder="At least 8 characters"
                      required
                      type="password"
                    />
                  </div>
                  <div className="eb-auth-field">
                    <label htmlFor="confirm-password">Confirm new password</label>
                    <input
                      autoComplete="new-password"
                      id="confirm-password"
                      maxLength={72}
                      minLength={8}
                      name="confirmPassword"
                      placeholder="Enter your new password again"
                      required
                      type="password"
                    />
                  </div>
                </>
              ) : (
                <div className="eb-auth-field">
                  <label htmlFor="recovery-email">Email address</label>
                  <input
                    autoComplete="email"
                    id="recovery-email"
                    name="email"
                    placeholder="you@example.com"
                    required
                    type="email"
                  />
                </div>
              )}

              <button className="eb-auth-submit" disabled={submitting} type="submit">
                {submitting
                  ? "Please wait..."
                  : isReset
                    ? "Update password"
                    : "Send reset link"}
                <span aria-hidden="true">→</span>
              </button>
            </form>
          )}

          {isReset && !missingToken && (
            <p className="eb-auth-recovery-link">
              Need a new link? <Link to="/forgot-password">Request another</Link>
            </p>
          )}
          {missingToken && (
            <p className="eb-auth-recovery-link">
              <Link to="/forgot-password">Request a new reset link</Link>
            </p>
          )}

          <p className="eb-auth-switch">
            Remembered your password? <Link to="/login">Back to sign in</Link>
          </p>

          <div className="eb-auth-security">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3 5.5 6v5c0 4.2 2.6 7.8 6.5 9.5 3.9-1.7 6.5-5.3 6.5-9.5V6L12 3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Reset links expire and can only be used once.</span>
          </div>
        </div>

        <p className="eb-auth-copyright">© Richson EduBridge</p>
      </section>
    </main>
  );
}
