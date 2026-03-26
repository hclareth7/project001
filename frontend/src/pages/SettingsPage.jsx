import { useState, useEffect } from "react";
import { getSettings, updateSettings } from "../api/client";

export default function SettingsPage() {
  const [settings, setSettings] = useState({ sla_timeout_minutes: 60, sla_reping_interval_minutes: 15 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch(() => setError("Could not load settings."))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setError(null);
    try {
      await updateSettings({
        sla_timeout_minutes: Number(settings.sla_timeout_minutes),
        sla_reping_interval_minutes: Number(settings.sla_reping_interval_minutes),
      });
      setSuccess(true);
    } catch {
      setError("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1><i className="fas fa-sliders-h"></i> Settings</h1>
        <p>Configure SLA timeouts and escalation intervals for the SLA Watchdog agent.</p>
      </div>

      <div className="card" style={{ maxWidth: 520 }}>
        <div className="card__header">
          <div className="card__title">
            <i className="fas fa-clock"></i> SLA Configuration
          </div>
        </div>

        {loading ? (
          <div className="empty-state"><span className="spinner"></span></div>
        ) : (
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label className="form-label" htmlFor="sla_timeout">
                <i className="fas fa-hourglass-start"></i> SLA Response Timeout (minutes)
              </label>
              <input
                id="sla_timeout"
                type="number"
                className="form-control"
                min={5}
                max={480}
                value={settings.sla_timeout_minutes}
                onChange={(e) => setSettings((s) => ({ ...s, sla_timeout_minutes: e.target.value }))}
              />
              <span className="form-hint">
                How long the SBR team has to respond before the SLA Watchdog fires. Default: 60 min.
              </span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sla_reping">
                <i className="fas fa-redo"></i> Re-ping Interval (minutes)
              </label>
              <input
                id="sla_reping"
                type="number"
                className="form-control"
                min={1}
                max={120}
                value={settings.sla_reping_interval_minutes}
                onChange={(e) => setSettings((s) => ({ ...s, sla_reping_interval_minutes: e.target.value }))}
              />
              <span className="form-hint">
                How often the Watchdog re-tags @directManager if still unresolved. Default: 15 min.
              </span>
            </div>

            {success && (
              <div className="alert alert-success" style={{ marginBottom: 16 }}>
                <i className="fas fa-check-circle"></i> Settings saved successfully.
              </div>
            )}
            {error && (
              <div className="alert alert-error" style={{ marginBottom: 16 }}>
                <i className="fas fa-times-circle"></i> {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner"></span> : <i className="fas fa-save"></i>}
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </form>
        )}
      </div>

      <div className="card" style={{ maxWidth: 520, marginTop: 24 }}>
        <div className="card__header">
          <div className="card__title">
            <i className="fas fa-robot"></i> Agent Status
          </div>
        </div>
        <table style={{ width: "100%", fontSize: "0.88rem" }}>
          <tbody>
            <tr>
              <td style={{ padding: "10px 0", fontWeight: 600 }}>
                <i className="fas fa-shield-alt" style={{ color: "var(--color-primary)", marginRight: 6 }}></i>
                Content Gatekeeper
              </td>
              <td>
                <span className="badge badge-resolved">Active</span>
              </td>
              <td style={{ color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Validates forms on submit</td>
            </tr>
            <tr>
              <td style={{ padding: "10px 0", fontWeight: 600 }}>
                <i className="fab fa-slack" style={{ color: "#4a154b", marginRight: 6 }}></i>
                Thread Analyst
              </td>
              <td>
                <span className="badge badge-resolved">Active</span>
              </td>
              <td style={{ color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Polls threads every 1 min</td>
            </tr>
            <tr>
              <td style={{ padding: "10px 0", fontWeight: 600 }}>
                <i className="fas fa-bell" style={{ color: "var(--color-warning)", marginRight: 6 }}></i>
                SLA Watchdog
              </td>
              <td>
                <span className="badge badge-resolved">Active</span>
              </td>
              <td style={{ color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Checks SLA every 1 min</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
