import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getSavedSettings } from "../api.js";
import { EmptyState, Loading, Notice, PageHeader } from "../shell.jsx";

export function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [health, setHealth] = useState(null);
  const [config, setConfig] = useState(null);
  const [runs, setRuns] = useState([]);
  const [projectKey, setProjectKey] = useState(getSavedSettings().jiraProjectKey ?? "");
  const [sprint, setSprint] = useState(null);
  const [sprintError, setSprintError] = useState("");
  const [sprintLoading, setSprintLoading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([api("/api/health"), api("/api/config/status"), api("/api/automations/runs")])
      .then(([healthResult, configResult, runsResult]) => {
        if (!active) return;
        setHealth(healthResult);
        setConfig(configResult);
        setRuns(runsResult.runs.slice(0, 5));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function refreshSprint(event) {
    event.preventDefault();
    setSprintError("");
    setSprint(null);
    if (!/^[A-Za-z0-9_-]{1,255}$/.test(projectKey)) {
      setSprintError("Enter a valid Jira project key.");
      return;
    }
    setSprintLoading(true);
    try {
      setSprint(await api(`/api/jira/projects/${encodeURIComponent(projectKey)}/sprint`));
    } catch (requestError) {
      setSprintError(requestError.message);
    } finally {
      setSprintLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="OVERVIEW"
        title="Project dashboard"
        description="A clear view of Atlassian integration health and recent automation."
        action={<Link className="button primary" to="/automation">＋ Publish summary</Link>}
      />
      {error && <Notice kind="error">{error}</Notice>}
      {loading ? <Loading label="Loading project overview..." /> : (
        <>
          <section className="metric-grid" aria-label="Integration overview">
            <article className="metric-card">
              <div className="metric-top"><span>Jira connection</span><span className={`status-pill ${config?.jira?.configured ? "good" : "muted"}`}>{config?.jira?.configured ? "Configured" : "Not configured"}</span></div>
              <p className="metric-value">{config?.jira?.configured ? "Ready to read" : "Setup needed"}</p>
              <Link to="/integrations">View integration settings <span aria-hidden="true">→</span></Link>
            </article>
            <article className="metric-card">
              <div className="metric-top"><span>Confluence connection</span><span className={`status-pill ${config?.confluence?.configured ? "good" : "muted"}`}>{config?.confluence?.configured ? "Configured" : "Not configured"}</span></div>
              <p className="metric-value">{config?.confluence?.configured ? "Ready to publish" : "Setup needed"}</p>
              <Link to="/integrations">View integration settings <span aria-hidden="true">→</span></Link>
            </article>
            <article className="metric-card">
              <div className="metric-top"><span>Database</span><span className={`status-pill ${health?.database === "connected" ? "good" : "muted"}`}>{health?.database === "connected" ? "Connected" : "Unavailable"}</span></div>
              <p className="metric-value">{runs.length} recent runs</p>
              <Link to="/runs">Open run history <span aria-hidden="true">→</span></Link>
            </article>
          </section>

          <section className="panel sprint-panel">
            <div className="section-heading">
              <div><p className="eyebrow">JIRA PROJECT</p><h2>Sprint progress</h2></div>
              <span className="subtle">Refresh is manual</span>
            </div>
            <form className="inline-form" onSubmit={refreshSprint}>
              <label htmlFor="project-key">Project key</label>
              <input id="project-key" value={projectKey} onChange={(event) => setProjectKey(event.target.value)} placeholder="e.g. TEAM" />
              <button className="button secondary" type="submit" disabled={sprintLoading}>{sprintLoading ? "Refreshing…" : "Refresh sprint"}</button>
            </form>
            {sprintError && <Notice kind="error">{sprintError}</Notice>}
            {sprint && (sprint.sprint ? (
              <div className="sprint-result">
                <div><span className="sprint-name">{sprint.sprint.name}</span><span className="status-pill good">{sprint.sprint.state}</span></div>
                <div className="count-list">
                  <span><strong>{sprint.issueCounts.total}</strong> issues</span>
                  {sprint.issueCounts.byStatus.map((item) => <span key={item.status}><strong>{item.count}</strong> {item.status}</span>)}
                </div>
                {sprint.issueCounts.truncated && <Notice kind="info">Status counts are capped at 1,000 issues for this refresh.</Notice>}
                <p className="subtle">Refreshed {new Date(sprint.refreshedAt).toLocaleString()}</p>
              </div>
            ) : <EmptyState title="No active sprint">{sprint.projectKey} has no active sprint right now.</EmptyState>)}
            {!sprint && !sprintError && <p className="helper-text">Enter a Jira project key and refresh to load summary-only sprint data.</p>}
          </section>

          <section className="panel">
            <div className="section-heading">
              <div><p className="eyebrow">ACTIVITY</p><h2>Recent automation</h2></div>
              <Link to="/runs" className="text-link">View all →</Link>
            </div>
            {runs.length === 0 ? (
              <EmptyState title="No automation runs yet">Your Confluence summary publishing activity will appear here.</EmptyState>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Automation</th><th>Status</th><th>Started</th><th /></tr></thead>
                  <tbody>{runs.map((run) => (
                    <tr key={run.id}>
                      <td><span className="strong">{run.input_summary?.title ?? "Project summary"}</span><small>{run.input_summary?.jiraProjectKey ?? "Project summary"}</small></td>
                      <td><span className={`status-pill ${run.status === "succeeded" ? "good" : run.status === "failed" ? "bad" : "muted"}`}>{run.status}</span></td>
                      <td>{new Date(run.started_at).toLocaleString()}</td>
                      <td><Link to={`/runs/${run.id}`} aria-label={`View run ${run.id}`}>Details →</Link></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
