import { useState } from "react";
import { Link } from "react-router-dom";
import "../Css/Landingpage.css";

/* ---------- Icons (inline SVG, no extra dependencies) ---------- */
const Icon = ({ children, size = 26 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const icons = {
  jamb: (
    <Icon>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H18v15H5.5A1.5 1.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A1.5 1.5 0 0 0 5.5 22H18" />
      <path d="M9 9h5M9 13h5" />
    </Icon>
  ),
  nin: (
    <Icon>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6.5 16c.5-1.6 1.6-2.4 2.5-2.4s2 .8 2.5 2.4M14 10h4M14 13.5h3" />
    </Icon>
  ),
  pin: (
    <Icon>
      <rect x="3" y="6" width="18" height="12" rx="2.5" />
      <path d="M3 10h18M7 15h3" />
    </Icon>
  ),
  admission: (
    <Icon>
      <path d="M2 9.5 12 5l10 4.5-10 4.5z" />
      <path d="M6 11.7V16c0 1.2 2.7 2.5 6 2.5s6-1.3 6-2.5v-4.3" />
    </Icon>
  ),
  olevel: (
    <Icon>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 14l2 2 4-4" />
    </Icon>
  ),
  more: (
    <Icon>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
      <path d="M17 13.5v7M13.5 17h7" />
    </Icon>
  ),
  convenience: (
    <Icon>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </Icon>
  ),
  access: (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </Icon>
  ),
  reliable: (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.3 2.8 2.8L16 9.5" />
    </Icon>
  ),
  secure: (
    <Icon>
      <path d="M12 3 5 6v5.5c0 4.2 2.8 7.8 7 9.5 4.2-1.7 7-5.3 7-9.5V6z" />
      <path d="m9 12 2.2 2.2L15 10.5" />
    </Icon>
  ),
  support: (
    <Icon>
      <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
      <rect x="3" y="13" width="4" height="6" rx="1.5" />
      <rect x="17" y="13" width="4" height="6" rx="1.5" />
      <path d="M19 19c0 1.4-1.8 2-4 2" />
    </Icon>
  ),
  arrow: (
    <Icon size={18}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  ),
  check: (
    <Icon size={16}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  ),
};

/* ---------- Content ---------- */
const navLinks = [
  { label: "Home", href: "#home" },
  { label: "Services", href: "#services" },
  { label: "About", href: "#about" },
  { label: "FAQs", href: "#faqs" },
  { label: "Contact", href: "#contact" },
];

const services = [
  {
    icon: icons.jamb,
    title: "JAMB Services",
    text: "Admission status, admission letter, result printing, profile code and registration number retrieval, and more.",
  },
  {
    icon: icons.nin,
    title: "NIN Services",
    text: "NIN-related services, including validation through supported third-party integrations.",
  },
  {
    icon: icons.pin,
    title: "PIN Vending",
    text: "Purchase supported examination and educational PINs directly from your dashboard.",
  },
  {
    icon: icons.admission,
    title: "Admission Support",
    text: "Accept or reject admission, check admission status with picture, and change-of-course payments.",
  },
  {
    icon: icons.olevel,
    title: "O’Level Services",
    text: "O’Level upload and confirmation to keep your admission documents in order.",
  },
  {
    icon: icons.more,
    title: "Other Services",
    text: "More academic and student services are being added as EduBridge grows.",
  },
];

const reasons = [
  {
    icon: icons.convenience,
    title: "Convenience",
    text: "Everything you need in one place. Pick a service, submit your details and pay online.",
  },
  {
    icon: icons.access,
    title: "Accessibility",
    text: "Built mobile-first so you can use EduBridge from your phone, wherever you are.",
  },
  {
    icon: icons.reliable,
    title: "Reliability",
    text: "Clear request tracking and notifications so you always know where things stand.",
  },
  {
    icon: icons.secure,
    title: "Security",
    text: "Your personal information and payments are handled with care and protected.",
  },
  {
    icon: icons.support,
    title: "Student Support",
    text: "A dedicated support team ready to help when you have questions.",
  },
];

const steps = [
  {
    title: "Create your account",
    text: "Sign up in minutes and log in to your personal dashboard.",
  },
  {
    title: "Choose a service",
    text: "Browse the available services and select the one you need.",
  },
  {
    title: "Submit your details",
    text: "Fill in the required information for your request.",
  },
  {
    title: "Pay securely online",
    text: "Complete your payment and track the request from your dashboard.",
  },
  {
    title: "Download your document",
    text: "Get notified and download completed documents when they are ready.",
  },
];

/* Replace these with real student feedback before launch. */
const testimonials = [
  {
    quote:
      "Having all my JAMB services in one place made things far less stressful. The dashboard is easy to follow.",
    role: "JAMB Candidate",
  },
  {
    quote:
      "I could track my request and download my document without having to ask around. Very straightforward.",
    role: "University Applicant",
  },
  {
    quote:
      "The platform works well on my phone and the support team answered my questions clearly.",
    role: "Polytechnic Applicant",
  },
];

const faqs = [
  {
    q: "What services can I get on EduBridge?",
    a: "EduBridge offers JAMB services, NIN services, PIN vending, admission support and O’Level services, with more educational services being added over time.",
  },
  {
    q: "How do I pay for a service?",
    a: "After you select a service and submit your details, you pay online through the platform. Your payment is recorded in your dashboard.",
  },
  {
    q: "How long does a request take?",
    a: "Processing times depend on the service and the relevant institution. You can follow the status of every request from your dashboard and you will receive notifications as it progresses.",
  },
  {
    q: "Where do I download my completed documents?",
    a: "Once a request is complete, the document appears in your dashboard, where you can download it at any time.",
  },
  {
    q: "Does EduBridge guarantee admission?",
    a: "No. EduBridge helps you access educational services more easily, but admission decisions are made solely by the relevant institutions.",
  },
  {
    q: "Is my personal information safe?",
    a: "We handle your information with care and use it only to deliver the services you request. See our Privacy Policy for details.",
  },
];

/* ---------- Hero visual ---------- */
function HeroVisual() {
  return (
    <div className="eb-visual" aria-hidden="true">
      <div className="eb-visual-glow" />
      <div className="eb-dash">
        <div className="eb-dash-top">
          <span className="eb-dot" />
          <span className="eb-dot" />
          <span className="eb-dot" />
        </div>
        <div className="eb-dash-greet">
          <div className="eb-avatar">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 9.5 12 5l10 4.5-10 4.5z" />
              <path d="M6 11.7V16c0 1.2 2.7 2.5 6 2.5s6-1.3 6-2.5v-4.3" />
            </svg>
          </div>
          <div>
            <div className="eb-line eb-line-w60" />
            <div className="eb-line eb-line-w40 eb-line-light" />
          </div>
        </div>
        <div className="eb-dash-grid">
          <div className="eb-tile eb-tile-a" />
          <div className="eb-tile eb-tile-b" />
          <div className="eb-tile eb-tile-c" />
          <div className="eb-tile eb-tile-d" />
        </div>
        <div className="eb-dash-list">
          <div className="eb-row">
            <span className="eb-row-ic" />
            <div className="eb-row-lines">
              <div className="eb-line eb-line-w70" />
              <div className="eb-line eb-line-w40 eb-line-light" />
            </div>
            <span className="eb-pill">Completed</span>
          </div>
          <div className="eb-row">
            <span className="eb-row-ic eb-row-ic-2" />
            <div className="eb-row-lines">
              <div className="eb-line eb-line-w60" />
              <div className="eb-line eb-line-w30 eb-line-light" />
            </div>
            <span className="eb-pill eb-pill-2">In progress</span>
          </div>
        </div>
      </div>

      <div className="eb-float eb-float-1">
        <span className="eb-float-ic">{icons.check}</span>
        <div>
          <strong>Document ready</strong>
          <small>Download from dashboard</small>
        </div>
      </div>
      <div className="eb-float eb-float-2">
        <span className="eb-float-ic eb-float-ic-2">{icons.secure}</span>
        <div>
          <strong>Secure payment</strong>
          <small>Tracked in real time</small>
        </div>
      </div>
    </div>
  );
}

/* ---------- Page ---------- */
export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="eb-page">
      {/* NAV */}
      <header className="eb-nav">
        <div className="eb-container eb-nav-inner">
          <a href="#home" className="eb-logo" onClick={closeMenu}>
            <img
              className="eb-logo-image"
              src="/logo.png"
              alt="Richson EduBridge — Your Education. Simplified."
            />
          </a>

          <nav className={`eb-links ${menuOpen ? "is-open" : ""}`}>
            {navLinks.map((l) => (
              <a key={l.label} href={l.href} onClick={closeMenu}>
                {l.label}
              </a>
            ))}
            <div className="eb-links-cta">
              <Link to="/login" className="eb-btn eb-btn-ghost" onClick={closeMenu}>
                Login
              </Link>
              <Link to="/register" className="eb-btn eb-btn-primary" onClick={closeMenu}>
                Get Started
              </Link>
            </div>
          </nav>

          <button
            className={`eb-burger ${menuOpen ? "is-open" : ""}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {/* HERO */}
      <section className="eb-hero" id="home">
        <div className="eb-container eb-hero-inner">
          <div className="eb-hero-copy">
            <span className="eb-badge">Richson EduBridge</span>
            <h1>
              Your Education. <span>Simplified.</span>
            </h1>
            <p>
              One trusted platform for JAMB services, NIN services, PIN vending and admission
              support. Choose a service, pay online, track your request and download your
              documents from one simple dashboard.
            </p>
            <div className="eb-hero-actions">
              <a href="#services" className="eb-btn eb-btn-light">
                Explore Services
              </a>
              <Link to="/register" className="eb-btn eb-btn-mint">
                Get Started {icons.arrow}
              </Link>
            </div>
            <ul className="eb-hero-points">
              <li>{icons.check} Easy online payments</li>
              <li>{icons.check} Request tracking</li>
              <li>{icons.check} Student support</li>
            </ul>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* SERVICES */}
      <section className="eb-section" id="services">
        <div className="eb-container">
          <div className="eb-head">
            <span className="eb-eyebrow">Our Services</span>
            <h2>Everything a student needs, in one place</h2>
            <p>
              From admission support to PINs and NIN services, EduBridge brings essential
              educational services together.
            </p>
          </div>
          <div className="eb-grid eb-grid-3">
            {services.map((s) => (
              <article className="eb-card eb-service" key={s.title}>
                <span className="eb-icon">{s.icon}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <Link to="/register" className="eb-link">
                  Get started {icons.arrow}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="eb-section eb-section-tint" id="why">
        <div className="eb-container">
          <div className="eb-head">
            <span className="eb-eyebrow">Why Choose EduBridge</span>
            <h2>Built around the student experience</h2>
            <p>Simple, secure and designed to save you time and stress.</p>
          </div>
          <div className="eb-grid eb-grid-5">
            {reasons.map((r) => (
              <article className="eb-card eb-reason" key={r.title}>
                <span className="eb-icon eb-icon-round">{r.icon}</span>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="eb-section" id="about">
        <div className="eb-container eb-about">
          <div className="eb-about-visual" aria-hidden="true">
            <div className="eb-about-card eb-about-card-1">
              <span className="eb-icon eb-icon-round">{icons.admission}</span>
              <strong>Made for Nigerian students</strong>
            </div>
            <div className="eb-about-card eb-about-card-2">
              <span className="eb-icon eb-icon-round">{icons.secure}</span>
              <strong>Trusted and secure</strong>
            </div>
            <div className="eb-about-ring" />
          </div>
          <div className="eb-about-copy">
            <span className="eb-eyebrow">About Us</span>
            <h2>A digital platform that simplifies academic processes</h2>
            <p>
              Richson EduBridge is a digital educational services platform committed to
              simplifying academic and student-related processes for students across Nigeria.
            </p>
            <p>
              We bring important services together in one convenient place, so students can
              spend less time worrying about paperwork and more time focused on their future.
            </p>
            <p className="eb-parent">
              A product of <strong>CodeByRichson</strong>
            </p>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="eb-section eb-section-navy" id="how">
        <div className="eb-container">
          <div className="eb-head eb-head-light">
            <span className="eb-eyebrow">How It Works</span>
            <h2>Five simple steps</h2>
            <p>From signing up to downloading your document.</p>
          </div>
          <ol className="eb-steps">
            {steps.map((s, i) => (
              <li className="eb-step" key={s.title}>
                <span className="eb-step-num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="eb-section" id="testimonials">
        <div className="eb-container">
          <div className="eb-head">
            <span className="eb-eyebrow">Student Feedback</span>
            <h2>What students are saying</h2>
          </div>
          <div className="eb-grid eb-grid-3">
            {testimonials.map((t) => (
              <figure className="eb-card eb-quote" key={t.role}>
                <span className="eb-quote-mark">“</span>
                <blockquote>{t.quote}</blockquote>
                <figcaption>
                  <span className="eb-quote-avatar">{t.role.charAt(0)}</span>
                  <span>{t.role}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="eb-section eb-section-tint" id="faqs">
        <div className="eb-container eb-faq-wrap">
          <div className="eb-head">
            <span className="eb-eyebrow">FAQs</span>
            <h2>Frequently asked questions</h2>
            <p>Quick answers about services, payments, processing and downloads.</p>
          </div>
          <div className="eb-faq">
            {faqs.map((f, i) => {
              const open = openFaq === i;
              return (
                <div className={`eb-faq-item ${open ? "is-open" : ""}`} key={f.q}>
                  <button
                    className="eb-faq-q"
                    onClick={() => setOpenFaq(open ? -1 : i)}
                    aria-expanded={open}
                  >
                    <span>{f.q}</span>
                    <span className="eb-faq-plus" />
                  </button>
                  <div className="eb-faq-a">
                    <p>{f.a}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="eb-cta-section">
        <div className="eb-container">
          <div className="eb-cta">
            <h2>Ready to simplify your education journey?</h2>
            <p>Create your free account and start using EduBridge today.</p>
            <Link to="/register" className="eb-btn eb-btn-mint eb-btn-lg">
              Create an Account {icons.arrow}
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="eb-footer" id="contact">
        <div className="eb-container eb-footer-grid">
          <div className="eb-footer-brand">
            <a href="#home" className="eb-logo eb-logo-light">
              <img
                className="eb-logo-image"
                src="/logo.png"
                alt="Richson EduBridge — Your Education. Simplified."
              />
            </a>
            <p>Richson EduBridge. Your Education. Simplified.</p>
            <small>A CodeByRichson product</small>
          </div>

          <div>
            <h4>Quick Links</h4>
            <ul>
              {navLinks.map((l) => (
                <li key={l.label}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Services</h4>
            <ul>
              {services.map((s) => (
                <li key={s.title}>
                  <a href="#services">{s.title}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Contact</h4>
            <ul>
              {/* Replace with your real contact details */}
              <li>
                <a href="mailto:support@example.com">support@example.com</a>
              </li>
              <li>
                <a href="tel:+2340000000000">WhatsApp: +234 812 998 1503</a>
              </li>
              <li>Nigeria</li>
            </ul>
          </div>
        </div>

        <div className="eb-container eb-footer-bottom">
          <span>© {new Date().getFullYear()} Richson EduBridge. All rights reserved.</span>
          <span className="eb-footer-legal">
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms of Service</a>
          </span>
        </div>
      </footer>
    </div>
  );
}