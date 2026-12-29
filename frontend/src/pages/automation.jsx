import { useState } from "react";
import { Link } from "react-router-dom";
import { api, getSavedSettings } from "../api.js";
import { Notice, PageHeader } from "../shell.jsx";

export function AutomationPage() {
  const saved = getSavedSettings();
  const [form, setForm] = useState({
    jiraProjectKey: saved.jiraProjectKey ?? "",
    spaceKey: saved.spaceKey ?? "",
    title: "",
    summary: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [published, setPublished] = useState(null);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setPublished(null);
    if (!window.confirm("Publish this project summary to Confluence?")) return;
    setSubmitting(true);
    try {
      setPublished(await api("/api/automations/project-summary", {
        method: "POST",
        body: JSON.stringify(form),
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="AUTOMATION" title="Publish project summary" description="Create a new Confluence page or update the page mapped to this Jira project and space." />
      <div className="automation-layout">
        <section className="panel form-panel">
          <div className="section-heading"><div><p className="eyebrow">PAGE CONTENT</p><h2>Summary details</h2></div><span className="step-count">01 / 01</span></div>
          {error && <Notice kind="error">{error}</Notice>}
          {published && <Notice kind="success">Page published successfully. <Link to={`/runs/${published.run.id}`}>View run details →</Link></Notice>}
          <form onSubmit={submit}>
            <div className="form-grid two-col">
              <label>Jira project key<input required maxLength="255" value={form.jiraProjectKey} onChange={(event) => update("jiraProjectKey", event.target.value)} placeholder="e.g. TEAM" /></label>
              <label>Confluence space key<input required maxLength="255" value={form.spaceKey} onChange={(event) => update("spaceKey", event.target.value)} placeholder="e.g. TEAM" /></label>
            </div>
            <label>Page title<input required maxLength="255" value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="Weekly project summary" /></label>
            <label>Summary<textarea required maxLength="10000" rows="8" value={form.summary} onChange={(event) => update("summary", event.target.value)} placeholder="Write the project summary to publish…" /><span className="field-note">{form.summary.length}/10,000 characters</span></label>
            <div className="form-actions"><span className="helper-text">Publishing requires a configured Confluence connection.</span><button className="button primary" type="submit" disabled={submitting}>{submitting ? "Publishing…" : "Publish to Confluence"}</button></div>
          </form>
        </section>
        <aside className="panel side-help">
          <p className="eyebrow">BEFORE YOU PUBLISH</p>
          <h2>What happens next?</h2>
          <ol className="steps-list">
            <li><span>1</span><div><strong>Validate</strong><p>Project, space, title, and summary are checked before the request runs.</p></div></li>
            <li><span>2</span><div><strong>Create or update</strong><p>The app creates a page or updates the mapped page in the selected space.</p></div></li>
            <li><span>3</span><div><strong>Track the result</strong><p>Success or failure is saved to run history.</p></div></li>
          </ol>
          <Link className="text-link" to="/integrations">Review integration settings →</Link>
        </aside>
      </div>
    </>
  );
}
