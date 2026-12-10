import "./BrandLoader.css";

export default function BrandLoader() {
  return (
    <main className="eb-brand-loader" role="status" aria-live="polite">
      <div className="eb-brand-loader__content">
        <img src="/logo.png" alt="EduBridge" />
        <div className="eb-brand-loader__progress" aria-hidden="true">
          <span />
        </div>
        <p>Loading your EduBridge experience…</p>
      </div>
    </main>
  );
}
