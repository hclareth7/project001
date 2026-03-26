import { useState } from "react";
import NewRequestForm from "../components/NewRequestForm";

export default function NewRequestPage() {
  const [successCase, setSuccessCase] = useState(null);

  return (
    <div>
      <div className="page-header">
        <h1><i className="fas fa-paper-plane"></i> New SBR Request</h1>
        <p>Fill out the form below. The Content Gatekeeper will validate your request before dispatching it to the SBR team's Slack channel.</p>
      </div>

      {successCase && (
        <div className="alert alert-success" style={{ marginBottom: "24px" }}>
          <i className="fas fa-check-circle"></i>
          <div>
            <strong>Request submitted successfully!</strong> Case ID: <code>{successCase._id}</code>
            <br />
            Your request has been posted to <code>{successCase.slack_channel}</code>.
            The SLA clock starts now — the team has 1 hour to respond.
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginLeft: 12 }}
              onClick={() => setSuccessCase(null)}
            >
              Submit another
            </button>
          </div>
        </div>
      )}

      {!successCase && (
        <div className="card">
          <div className="card__header">
            <div className="card__title">
              <i className="fas fa-edit"></i> Request Details
            </div>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
              <i className="fas fa-shield-alt"></i> Powered by Content Gatekeeper
            </span>
          </div>
          <NewRequestForm onSuccess={setSuccessCase} />
        </div>
      )}
    </div>
  );
}
