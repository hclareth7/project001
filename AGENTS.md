# AGENTS.md - SBR Synergy Portal Architecture

This document details the agentic intelligence and AI model orchestration for the **SBR Synergy Portal**, built with **Python Flask** and **ReactJS**.

---

## 1. Agent Personas

### A. Content Gatekeeper (Form Validator)
* [cite_start]**Model:** Models.corp (Sandbox Access)[cite: 70].
* **Objective:** Ensure every request submitted from the Web App meets the technical requirements of the selected SBR.
* **Specific Skills:**
    * `shift-networking`
    * `sysmgmt`
    * `shift-hosted`
* **Task:** Audit the user's input on the ReactJS frontend. If the content is insufficient, the agent blocks the submission and suggests specific improvements.

### B. Thread Analyst (Response Classifier)
* **Model:** Models.corp (LLM Tool-use).
* **Objective:** Monitor the Slack thread to determine whether a response constitutes effective handling of the case.
* [cite_start]**Logic:** Unlike a basic bot that counts messages, this agent analyzes the text to distinguish between "an automated message" and "a human response from an SBR".
* **Integration:** Consumes the Slack API to read threads and updates the case status in the Flask database.

### C. SLA Watchdog (Autonomous Monitor)
* **Model:** Backend logic + Natural language generation.
* **Objective:** Alert the manager if a request does not receive a valid response within the stipulated time.
* **SLA Configuration:** 1 hour by default (adjustable from the Web App settings).
* **Action:** If the `Thread Analyst` does not confirm a response within 60 minutes, this agent drafts an executive summary and publishes it as a reply in the **same thread of the SBR channel**, tagging the requester's `@directManager`. If the manager does not respond, the agent repeats the ping in cycles until the `Thread Analyst` detects valid activity.

---

## 2. Agentic Workflow

1. **Capture:** The user fills out the template in the Web App (ReactJS + FontAwesome). The visual style follows the guidelines in `DESIGN.PNG`.
2. [cite_start]**Pre-flight Audit:** The `Content Gatekeeper` validates the information via the Flask API[cite: 59].
3. **Dispatch:** The Flask API publishes the message to the SBR's Slack channel (e.g. `#shift-networking`). *In case of a Slack API failure, the system automatically retries up to 3 times with exponential backoff. If all retries fail, the user is notified in the Web App to retry manually.*
4. **Active Listening:** The Web App uses the Slack API to fetch replies from the thread.
5. **Intent Evaluation:** The `Thread Analyst` processes the thread messages. If it identifies a valid response, it marks the case as "In Progress" and stops the SLA clock.
6. **Escalation:** If the clock reaches 1 hour without confirmation, the `SLA Watchdog` fires the alert to the manager by posting in the same thread of the SBR channel with a tag to `@directManager`.
7. **Cyclic Re-ping:** If the manager does not respond to the first tag, the `SLA Watchdog` repeats the ping in the same thread at regular intervals until the `Thread Analyst` detects valid activity.
8. **Case Closure:** The `Thread Analyst` detects a valid response from the SBR or the manager and updates the case status to "Resolved" in the Flask database.

---

## 3. Prompt Specifications (Open Spec Framework)

### [Prompt: Content_Gatekeeper_v1]
> **Role:** Form Validation Agent.
> **Task:** Evaluate the user's request form content against the technical requirements of the selected SBR skill.
> **Input:** JSON with form fields: `{ "subject": "...", "description": "...", "priority": "...", "skill_target": "shift-networking|sysmgmt|shift-hosted" }`.
> **Logic:** Determine if the content is technically sufficient and actionable for the target SBR. Flag vague, incomplete, or off-skill fields.
> **Output:** JSON `{ "is_valid": true/false, "missing_fields": [], "suggestions": [] }`.

### [Prompt: Response_Classifier_v1]
> **Role:** Support Collaboration Monitor.
> **Task:** Analyze the last messages in a Slack thread.
> **Input:** List of messages from Slack API.
> **Logic:** Identify if any message is a technical response from an SBR or just a bot notification.
> **Output:** JSON `{ "is_responded": true/false, "confidence_score": 0.0-1.0 }`.

### [Prompt: SLA_Escalation_Redactor]
> **Role:** Operations Communication Agent.
> **Task:** Draft a message for a Support Manager.
> **Context:** A request in `[SBR_NAME]` has exceeded the 1-hour SLA.
> **Output:** A concise message explaining the delay and providing the link to the thread.

---

## 4. Standards & Security (Guardrails)

* [cite_start]**Approved Tools:** Strict use of **Models.corp** and **Claude Code** for development[cite: 31, 83, 84].
* [cite_start]**Data Privacy:** The use of real customer data in the portal is strictly prohibited; the system is designed to handle AI-generated synthetic data for the prototype[cite: 34, 87].
* [cite_start]**Infrastructure:** Python Flask backend operating within the internal network with VPN access[cite: 62].
* **Slack Error Handling:** Upon a Slack API failure, the backend automatically retries up to 3 times with exponential backoff. If all retries fail, the Web App notifies the user to retry manually.
* **Authentication (Roadmap):** Authentication via corporate SSO/LDAP is planned for a future phase. For now, access is restricted exclusively to users on the internal network via VPN.