import { useState, useEffect, useCallback } from "react";
import { listCases } from "../api/client";
import StatusBadge from "../components/StatusBadge";
import CaseDetailModal from "../components/CaseDetailModal";

const FILTERS = ["All", "Open", "In Progress", "Escalated", "Resolved", "Closed"];

const SKILL_ICON = {
  "shift-networking": "fa-network-wired",
  sysmgmt: "fa-server",
  "shift-hosted": "fa-cloud",
};

export default function CasesPage() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedCase, setSelectedCase] = useState(null);
  const [error, setError] = useState(null);

  const fetchCases = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listCases(activeFilter === "All" ? "" : activeFilter);
      setCases(data);
    } catch {
      setError("Failed to load cases. Make sure the API is running.");
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    fetchCases();
    // Poll every 30 seconds for live updates
    const interval = setInterval(fetchCases, 30000);
    return () => clearInterval(interval);
  }, [fetchCases]);

  function handleStatusChange(id, newStatus) {
    setCases((prev) =>
      prev.map((c) => (c._id === id ? { ...c, status: newStatus } : c))
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1><i className="fas fa-list-ul"></i> Cases</h1>
        <p>All support requests. Click a case to view details, thread activity and update status.</p>
      </div>

      <div className="card">
        <div className="toolbar">
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`filter-chip ${activeFilter === f ? "active" : ""}`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}
          <button
            className="btn btn-ghost btn-sm"
            style={{ marginLeft: "auto" }}
            onClick={fetchCases}
            disabled={loading}
          >
            {loading ? <span className="spinner"></span> : <i className="fas fa-sync-alt"></i>}
            Refresh
          </button>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <i className="fas fa-times-circle"></i> {error}
          </div>
        )}

        {loading && cases.length === 0 ? (
          <div className="empty-state">
            <span className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }}></span>
            <p style={{ marginTop: 16 }}>Loading cases...</p>
          </div>
        ) : cases.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-inbox"></i>
            <p>No cases found{activeFilter !== "All" ? ` with status "${activeFilter}"` : ""}.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Skill</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>SLA</th>
                  <th>Pings</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {cases.map((c) => (
                  <tr
                    key={c._id}
                    style={{ cursor: "pointer" }}
                    onClick={() => setSelectedCase(c)}
                  >
                    <td>
                      <span style={{ fontWeight: 600 }}>{c.subject}</span>
                      {c.requester && (
                        <span style={{ display: "block", fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
                          {c.requester}
                        </span>
                      )}
                    </td>
                    <td>
                      <i className={`fas ${SKILL_ICON[c.skill_target] || "fa-cog"}`}></i>{" "}
                      <code style={{ fontSize: "0.8rem" }}>{c.skill_target}</code>
                    </td>
                    <td>
                      <span className={`priority-${c.priority?.toLowerCase()}`}>
                        <i className="fas fa-flag"></i> {c.priority}
                      </span>
                    </td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>
                      {c.sla_breached ? (
                        <span style={{ color: "var(--color-danger)", fontWeight: 700, fontSize: "0.8rem" }}>
                          <i className="fas fa-exclamation-triangle"></i> Breached
                        </span>
                      ) : (
                        <span style={{ color: "var(--color-success)", fontSize: "0.8rem" }}>
                          <i className="fas fa-check"></i> OK
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      {c.ping_count > 0 ? (
                        <span style={{ color: "var(--color-danger)", fontWeight: 700 }}>
                          <i className="fas fa-bell"></i> {c.ping_count}
                        </span>
                      ) : (
                        <span style={{ color: "var(--color-text-muted)" }}>—</span>
                      )}
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", whiteSpace: "nowrap" }}>
                      {c.created_at ? new Date(c.created_at).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedCase && (
        <CaseDetailModal
          case={selectedCase}
          onClose={() => setSelectedCase(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
