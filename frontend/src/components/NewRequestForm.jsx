import { useState } from "react";
import { validateForm, createCase } from "../api/client";

const SKILLS = [
  { value: "shift-networking", label: "Shift Networking", icon: "fa-network-wired" },
  { value: "sysmgmt", label: "Sys Management", icon: "fa-server" },
  { value: "shift-hosted", label: "Shift Hosted", icon: "fa-cloud" },
];

const PRIORITIES = ["Low", "Medium", "High", "Critical"];

const EMPTY_FORM = {
  subject: "",
  description: "",
  priority: "Medium",
  skill_target: "shift-networking",
  requester: "",
};

export default function NewRequestForm({ onSuccess }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [validation, setValidation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setValidation(null);
    setFieldErrors((fe) => ({ ...fe, [name]: null }));
    setError(null);
  }

  async function handleValidate(e) {
    e.preventDefault();
    setValidating(true);
    setValidation(null);
    setError(null);
    try {
      const result = await validateForm({
        subject: form.subject,
        description: form.description,
        priority: form.priority,
        skill_target: form.skill_target,
      });
      setValidation(result);
    } catch {
      setError("Could not reach the validation service. Please try again.");
    } finally {
      setValidating(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const created = await createCase(form);
      setForm(EMPTY_FORM);
      setValidation(null);
      if (onSuccess) onSuccess(created);
    } catch (err) {
      if (err?.suggestions) {
        setValidation(err);
      } else {
        setError(err?.error || "Failed to submit the request. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  const isValidated = validation?.is_valid === true;

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Requester */}
      <div className="form-group">
        <label className="form-label" htmlFor="requester">
          <i className="fas fa-user"></i> Your Name / Email
        </label>
        <input
          id="requester"
          name="requester"
          className="form-control"
          placeholder="john.doe@company.com"
          value={form.requester}
          onChange={handleChange}
          required
        />
      </div>

      {/* Skill target */}
      <div className="form-group">
        <label className="form-label">
          <i className="fas fa-bullseye"></i> Target SBR Skill
        </label>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {SKILLS.map((s) => (
            <button
              key={s.value}
              type="button"
              className={`filter-chip ${form.skill_target === s.value ? "active" : ""}`}
              onClick={() => setForm((f) => ({ ...f, skill_target: s.value }))}
            >
              <i className={`fas ${s.icon}`}></i> {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Priority */}
      <div className="form-group">
        <label className="form-label" htmlFor="priority">
          <i className="fas fa-flag"></i> Priority
        </label>
        <select
          id="priority"
          name="priority"
          className="form-control"
          value={form.priority}
          onChange={handleChange}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Subject */}
      <div className="form-group">
        <label className="form-label" htmlFor="subject">
          <i className="fas fa-heading"></i> Subject
        </label>
        <input
          id="subject"
          name="subject"
          className={`form-control ${fieldErrors.subject ? "is-error" : ""}`}
          placeholder="Brief description of the issue"
          value={form.subject}
          onChange={handleChange}
          required
        />
        {fieldErrors.subject && (
          <span className="form-error">
            <i className="fas fa-exclamation-circle"></i> {fieldErrors.subject}
          </span>
        )}
      </div>

      {/* Description */}
      <div className="form-group">
        <label className="form-label" htmlFor="description">
          <i className="fas fa-align-left"></i> Description
        </label>
        <textarea
          id="description"
          name="description"
          className={`form-control ${fieldErrors.description ? "is-error" : ""}`}
          placeholder="Provide technical details: affected systems, error messages, steps to reproduce..."
          value={form.description}
          onChange={handleChange}
          rows={5}
          required
        />
        <span className="form-hint">
          Include environment, affected components, and what you have already tried.
        </span>
        {fieldErrors.description && (
          <span className="form-error">
            <i className="fas fa-exclamation-circle"></i> {fieldErrors.description}
          </span>
        )}
      </div>

      {/* Validation feedback */}
      {validation && !validation.is_valid && (
        <div className="validation-panel">
          <div className="validation-panel__title">
            <i className="fas fa-exclamation-triangle"></i>
            Content Gatekeeper — Improvements needed
          </div>
          <ul>
            {validation.suggestions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {validation && validation.is_valid && (
        <div className="alert alert-success" style={{ marginBottom: "16px" }}>
          <i className="fas fa-check-circle"></i>
          Content validated by Content Gatekeeper. Ready to submit.
        </div>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginBottom: "16px" }}>
          <i className="fas fa-times-circle"></i>
          {error}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleValidate}
          disabled={validating || loading}
        >
          {validating ? (
            <span className="spinner"></span>
          ) : (
            <i className="fas fa-shield-alt"></i>
          )}
          {validating ? "Validating..." : "Validate"}
        </button>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || validating}
        >
          {loading ? (
            <span className="spinner"></span>
          ) : (
            <i className="fas fa-paper-plane"></i>
          )}
          {loading ? "Submitting..." : "Submit Request"}
        </button>
      </div>

      {!isValidated && !validation && (
        <p className="form-hint" style={{ marginTop: "8px" }}>
          <i className="fas fa-info-circle"></i> You can validate your request first before submitting.
        </p>
      )}
    </form>
  );
}
