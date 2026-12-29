import { useEffect, useState } from "react";
import { api, getSavedSettings, saveSettings } from "../api.js";
import { EmptyState, Loading, Notice, PageHeader } from "../shell.jsx";

export function IntegrationPage() {
  const [config, setConfig] = useState(null);
  const [projectKey, setProjectKey] = useState(getSavedSettings().jiraProjectKey ?? "");
  const [spaceKey, setSpaceKey] = useState(getSavedSettings().spaceKey ?? "");
  const [projects, setProjects] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api("/api/config/status").then(setConfig).catch((requestError) => setError(requestError.message));
  }, []);

  function save() {
    saveSettings({ jiraProjectKey: projectKey.trim(), spaceKey: spaceKey.trim() });
    setSuccess("Project and space keys saved in this browser.");
    setError("");
  }

  async function loadProjects() {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await api("/api/jira/projects");
      setProjects(result.projects);
      setSuccess(`Loaded ${result.projects.length} Jira project${result.projects.length === 1 ? "" : "s"}.`);
    } catch (requestError) {
      setError(requestError.message);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadSpaces() {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const result = await api("/api/confluence/spaces");
      setSpaces(result.spaces);
      setSuccess(`Loaded ${result.spaces.length} Confluence space${result.spaces.length === 1 ? "" : "s"}.`);
    } catch (requestError) {
      setError(requestError.message);
      setSpaces([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="CONNECTIONS" title="Integrations" description="Review connection readiness and choose the project and space used by this browser." />
      {error && <Notice kind="error">{error}</Notice>}
      {success && <Notice kind="success">{success}</Notice>}
      {!config ? <Loading label="Checking integration configuration..." /> : (
        <section className="metric-grid integration-cards">
          <article className="metric-card integration-card">
            <div className="integration-icon jira-icon" aria-hidden="true">J</div>
            <div className="metric-top"><span>Jira Cloud</span><span className={`status-pill ${config.jira.configured ? "good" : "muted"}`}>{config.jira.configured ? "Configured" : "Not configured"}</span></div>
            <p className="card-copy">{config.jira.configured ? "Backend credentials are present. Test access by loading projects." : "Set JIRA_BASE_URL, JIRA_ACCOUNT_EMAIL, and JIRA_API_TOKEN on the backend."}</p>
            <button type="button" className="button secondary" onClick={loadProjects} disabled={loading}>Check Jira access</button>
          </article>
          <article className="metric-card integration-card">
            <div className="integration-icon confluence-icon" aria-hidden="true">C</div>
            <div className="metric-top"><span>Confluence Cloud</span><span className={`status-pill ${config.confluence.configured ? "good" : "muted"}`}>{config.confluence.configured ? "Configured" : "Not configured"}</span></div>
            <p className="card-copy">{config.confluence.configured ? "Backend credentials are present. Test access by loading spaces." : "Set CONFLUENCE_BASE_URL, CONFLUENCE_ACCOUNT_EMAIL, and CONFLUENCE_API_TOKEN on the backend."}</p>
            <button type="button" className="button secondary" onClick={loadSpaces} disabled={loading}>Check Confluence access</button>
          </article>
        </section>
      )}
      {loading && <Loading label="Checking Atlassian access..." />}
      {projects.length > 0 && <section className="panel"><div className="section-heading"><h2>Accessible Jira projects</h2></div><div className="chips">{projects.map((project) => <button key={project.key} className="choice-chip" type="button" onClick={() => setProjectKey(project.key)}><strong>{project.key}</strong>{project.name}</button>)}</div></section>}
      {spaces.length > 0 && <section className="panel"><div className="section-heading"><h2>Accessible Confluence spaces</h2></div><div className="chips">{spaces.map((space) => <button key={space.key} className="choice-chip" type="button" onClick={() => setSpaceKey(space.key)}><strong>{space.key}</strong>{space.name}</button>)}</div></section>}
      {!loading && projects.length === 0 && spaces.length === 0 && !error && <EmptyState title="No integration checks run">Check Jira or Confluence access to confirm the backend credentials work.</EmptyState>}
      <section className="panel">
        <div className="section-heading"><div><p className="eyebrow">WORKSPACE DEFAULTS</p><h2>Project and space</h2></div></div>
        <p className="helper-text">These non-secret defaults are saved only in this browser. API tokens are configured server-side and never shown here.</p>
        <div className="form-grid two-col">
          <label>Jira project key<input value={projectKey} onChange={(event) => setProjectKey(event.target.value)} placeholder="e.g. TEAM" /></label>
          <label>Confluence space key<input value={spaceKey} onChange={(event) => setSpaceKey(event.target.value)} placeholder="e.g. TEAM" /></label>
        </div>
        <button type="button" className="button primary" onClick={save}>Save workspace defaults</button>
      </section>
    </>
  );
}
