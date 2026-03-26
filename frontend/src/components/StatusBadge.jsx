const STATUS_MAP = {
  Open: "badge-open",
  "In Progress": "badge-inprogress",
  Escalated: "badge-escalated",
  Resolved: "badge-resolved",
  Closed: "badge-closed",
};

const STATUS_ICON = {
  Open: "fa-circle",
  "In Progress": "fa-spinner",
  Escalated: "fa-exclamation-triangle",
  Resolved: "fa-check-circle",
  Closed: "fa-times-circle",
};

export default function StatusBadge({ status }) {
  const cls = STATUS_MAP[status] || "badge-closed";
  const icon = STATUS_ICON[status] || "fa-circle";
  return (
    <span className={`badge ${cls}`}>
      <i className={`fas ${icon}`}></i>
      {status}
    </span>
  );
}
