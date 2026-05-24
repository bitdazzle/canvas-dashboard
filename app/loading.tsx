export default function Loading() {
  return (
    <>
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="url(#paint0_linear_logo_loading)" />
              <path d="M8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12Z" fill="white" />
              <defs>
                <linearGradient id="paint0_linear_logo_loading" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#3B82F6" />
                  <stop offset="1" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
            </svg>
            <h1>Student Hub</h1>
          </div>
        </div>
      </header>
      <main className="main-content">
        <section className="dashboard-intro">
          <p className="intro-eyebrow">Student Hub</p>
          <h2 className="intro-title">Assignments Dashboard</h2>
        </section>
        <section className="dashboard-section">
          <div className="week-grid">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
        </section>
        <section className="dashboard-section courses-summary">
          <div className="skeleton-item" style={{ height: 200 }} />
        </section>
      </main>
    </>
  );
}
