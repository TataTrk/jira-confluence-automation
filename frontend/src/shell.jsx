import { NavLink, Outlet } from "react-router-dom";

const navigation = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/integrations", label: "Integrations" },
  { to: "/automation", label: "Publish summary" },
  { to: "/runs", label: "Run history" },
];

export function AppLayout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Atlassian Project Hub home">
          <span className="brand-mark" aria-hidden="true">A</span>
          <span>Project Hub</span>
        </a>
        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            >
              <span className="nav-dot" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="note-icon" aria-hidden="true">i</span>
          <p>Credentials stay on the backend. Configure Atlassian access through environment variables.</p>
        </div>
        <div className="sidebar-footer">LOCAL PROTOTYPE</div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <span>Jira + Confluence</span>
          <span className="local-badge"><span aria-hidden="true" /> Local workspace</span>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Notice({ kind = "info", children }) {
  return <div className={`notice ${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>;
}

export function Loading({ label = "Loading..." }) {
  return <p className="loading" role="status">{label}</p>;
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      <span className="empty-mark" aria-hidden="true">—</span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
