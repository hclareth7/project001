import { useState } from "react";
import { getCaseThread, updateCaseStatus } from "../api/client";
import StatusBadge from "./StatusBadge";

const STATUS_OPTIONS = ["Open", "In Progress", "Escalated", "Resolved", "Closed"];

export default function CaseDetailModal({ case: c, onClose, onStatusChange }) {
  const [thread, setThread] = useState(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(c.status);

  async function handleFetchThread() {
    setLoadingThread(true);
    try {
      const data = await getCaseThread(c._id);
      setThread(data);
    } catch {
      setThread({ error: "Could not fetch thread." });
    } finally {
      setLoadingThread(false);
    }
  }

  async function handleStatusChange() {
    if (selectedStatus === c.status) return;
    setUpdatingStatus(true);
    try {
      await updateCaseStatus(c._id, selectedStatus);
      if (onStatusChange) onStatusChange(c._id, selectedStatus);
      onClose();
    } catch {
      // ignore
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="modal__close" onClick={onClose}>
          <i className="fas fa-times"></i>
        </button>

        <div className="modal__title">
          <i className="fas fa-ticket-alt"></i>
          Case Details
        </div>

        <table style={{ width: "100%", marginBottom: "16px", fontSize: "0.88rem" }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12, whiteSpace: "nowrap" }}>ID</td>
              <td style={{ fontFamily: "monospace", fontSize: "0.8rem", color: "#6a6a6a" }}>{c._id}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12 }}>Subject</td>
              <td>{c.subject}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12 }}>Requester</td>
              <td>{c.requester || "—"}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12 }}>Skill</td>
              <td><code>{c.skill_target}</code></td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12 }}>Priority</td>
              <td className={`priority-${c.priority?.toLowerCase()}`}>
                <i className="fas fa-flag"></i> {c.priority}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12 }}>Status</td>
              <td><StatusBadge status={c.status} /></td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12 }}>SLA Breached</td>
              <td>
                {c.sla_breached
                  ? <span style={{ color: "var(--color-danger)" }}><i className="fas fa-exclamation-triangle"></i> Yes</span>
                  : <span style={{ color: "var(--color-success)" }}><i className="fas fa-check"></i> No</span>}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12 }}>Pings</td>
              <td>{c.ping_count ?? 0}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700, paddingBottom: 6, paddingRight: 12 }}>Created</td>
              <td>{c.created_at ? new Date(c.created_at).toLocaleString() : "—"}</td>
            </tr>
          </tbody>
        </table>

        <div className="form-group">
          <label className="form-label"><i className="fas fa-align-left"></i> Description</label>
          <div style={{ background: "#f5f5f5", padding: "10px 12px", borderRadius: 4, fontSize: "0.88rem", whiteSpace: "pre-wrap" }}>
            {c.description}
          </div>
        </div>

        {/* Status updater */}
        <div className="form-group" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select
            className="form-control"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{ maxWidth: 180 }}
          >
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleStatusChange}
            disabled={updatingStatus || selectedStatus === c.status}
          >
            {updatingStatus ? <span className="spinner"></span> : <i className="fas fa-save"></i>}
            Update Status
          </button>
        </div>

        {/* Slack Thread viewer */}
        <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontWeight: 700, fontSize: "0.88rem" }}>
              <i className="fab fa-slack"></i> Slack Thread
            </span>
            <button className="btn btn-ghost btn-sm" onClick={handleFetchThread} disabled={loadingThread}>
              {loadingThread ? <span className="spinner"></span> : <i className="fas fa-sync-alt"></i>}
              {loadingThread ? "Loading..." : "Fetch Thread"}
            </button>
          </div>

          {thread?.error && <div className="alert alert-error">{thread.error}</div>}

          {thread && !thread.error && (
            <>
              {thread.classification && (
                <div className={`alert ${thread.classification.is_responded ? "alert-success" : "alert-warning"}`} style={{ marginBottom: 10 }}>
                  <i className={`fas ${thread.classification.is_responded ? "fa-check-circle" : "fa-clock"}`}></i>
                  <span>
                    Thread Analyst: <strong>{thread.classification.is_responded ? "Valid SBR response detected" : "No valid response yet"}</strong>
                    &nbsp;(confidence: {(thread.classification.confidence_score * 100).toFixed(0)}%)
                  </span>
                </div>
              )}
              {thread.messages?.length === 0 && (
                <div className="empty-state" style={{ padding: "12px" }}>
                  <i className="fas fa-comment-slash"></i>
                  <p>No replies in this thread yet.</p>
                </div>
              )}
              {thread.messages?.map((msg, i) => {
                const isBot = Boolean(msg.bot_id || msg.subtype === "bot_message");
                return (
                  <div key={i} className={`thread-message ${isBot ? "is-bot" : "is-human"}`}>
                    <div className="thread-message__user">
                      <i className={`fas ${isBot ? "fa-robot" : "fa-user"}`}></i>
                      {isBot ? "Bot" : msg.user || "SBR Member"}
                    </div>
                    <div className="thread-message__text">{msg.text}</div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
