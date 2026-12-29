import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { EmptyState, Loading, Notice, PageHeader } from "../shell.jsx";

function Status({ value }) {
  const kind = value === "succeeded" ? "good" : value === "failed" ? "bad" : "muted";
  return <span className={`status-pill ${kind}`}>{value}</span>;
}

export function RunsPage() {
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const query = new URLSearchParams();
    if (status) query.set("status", status);
    if (type) query.set("type", type);
    api(`/api/automations/runs${query.size ? `?${query}` : ""}`)
      .then((result) => { if (active) setRuns(result.runs); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status, type]);

  return (
    <>
      <PageHeader eyebrow="ACTIVITY" title="Run history" description="Review automation outcomes, timestamps, and actionable failure details." />
      <section className="panel">
        <div className="filter-row">
          <label>Status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option><option value="queued">Queued</option><option value="running">Running</option><option value="succeeded">Succeeded</option><option value="failed">Failed</option>
            </select>
          </label>
          <label>Automation
            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="">All automation</option><option value="project-summary">Project summary</option>
            </select>
          </label>
          <span className="subtle">{runs.length} result{runs.length === 1 ? "" : "s"}</span>
        </div>
        {error && <Notice kind="error">{error}</Notice>}
        {loading ? <Loading label="Loading run history..." /> : runs.length === 0 ? (
          <EmptyState title="No matching runs">Try changing the filters or publish a project summary.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Run</th><th>Type</th><th>Status</th><th>Started</th><th>Finished</th><th /></tr></thead>
              <tbody>{runs.map((run) => (
                <tr key={run.id}>
                  <td><Link className="strong" to={`/runs/${run.id}`}>Run #{run.id}</Link><small>{run.input_summary?.title ?? "Project summary"}</small></td>
                  <td>{run.automation_type}</td><td><Status value={run.status} /></td>
                  <td>{new Date(run.started_at).toLocaleString()}</td>
                  <td>{run.finished_at ? new Date(run.finished_at).toLocaleString() : "—"}</td>
                  <td><Link to={`/runs/${run.id}`}>Details →</Link></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export function RunDetailPage() {
  const { id } = useParams();
  const [run, setRun] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setRun(null);
    setError("");
    api(`/api/automations/runs/${encodeURIComponent(id)}`)
      .then((result) => setRun(result.run))
      .catch((requestError) => setError(requestError.message));
  }, [id]);

  return (
    <>
      <PageHeader eyebrow="RUN DETAILS" title={`Run #${id}`} description="Complete outcome and safe diagnostic details for this automation." action={<Link className="button secondary" to="/runs">← Back to history</Link>} />
      {error && <Notice kind="error">{error}</Notice>}
      {!run && !error && <Loading label="Loading run details..." />}
      {run && <section className="panel detail-panel">
        <div className="detail-heading"><div><p className="eyebrow">OUTCOME</p><h2>{run.input_summary?.title ?? "Project summary"}</h2></div><Status value={run.status} /></div>
        <dl className="detail-grid">
          <div><dt>Automation type</dt><dd>{run.automation_type}</dd></div>
          <div><dt>Jira project</dt><dd>{run.input_summary?.jiraProjectKey ?? "—"}</dd></div>
          <div><dt>Confluence space</dt><dd>{run.input_summary?.spaceKey ?? "—"}</dd></div>
          <div><dt>Started</dt><dd>{new Date(run.started_at).toLocaleString()}</dd></div>
          <div><dt>Finished</dt><dd>{run.finished_at ? new Date(run.finished_at).toLocaleString() : "—"}</dd></div>
          {run.error_code && <div><dt>Error code</dt><dd>{run.error_code}</dd></div>}
        </dl>
        {run.error_message && <Notice kind="error">{run.error_message}</Notice>}
        {run.result_summary?.url && <p className="result-link"><a href={run.result_summary.url} target="_blank" rel="noreferrer">Open Confluence page ↗</a></p>}
        {run.result_summary && <><h3>Result summary</h3><pre className="json-summary">{JSON.stringify(run.result_summary, null, 2)}</pre></>}
      </section>}
    </>
  );
}
