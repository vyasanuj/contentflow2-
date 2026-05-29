"use client";

import { useState, useCallback } from "react";

interface Workspace {
  id: string;
  name: string;
}

interface InviteFormProps {
  workspaces: Workspace[];
  onInvited: () => void;
}

export default function InviteForm({ workspaces, onInvited }: InviteFormProps) {
  const [email, setEmail] = useState("");
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successData, setSuccessData] = useState<{ token: string; warning?: string } | null>(null);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim() || !workspaceId) return;

      setLoading(true);
      setError("");
      setSuccessData(null);

      try {
        const res = await fetch("/api/invites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            workspaceId,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error ?? "Failed to create invite.");
        } else {
          setSuccessData({
            token: data.invite.token,
            warning: data.warning,
          });
          setEmail("");
          onInvited();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error.");
      } finally {
        setLoading(false);
      }
    },
    [email, workspaceId, onInvited]
  );

  return (
    <form onSubmit={handleSubmit} className="entity-form">
      <h3 className="entity-form__title">✉️ Invite Client</h3>

      <div className="entity-form__field">
        <label htmlFor="invite-ws" className="entity-form__label">
          Workspace
        </label>
        <select
          id="invite-ws"
          value={workspaceId}
          onChange={(e) => setWorkspaceId(e.target.value)}
          disabled={loading || workspaces.length === 0}
          className="entity-form__select"
          required
        >
          {workspaces.length === 0 && (
            <option value="">— Create a workspace first —</option>
          )}
          {workspaces.map((ws) => (
            <option key={ws.id} value={ws.id}>
              {ws.name}
            </option>
          ))}
        </select>
      </div>

      <div className="entity-form__field">
        <label htmlFor="invite-email" className="entity-form__label">
          Client Email
        </label>
        <input
          id="invite-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="client@example.com"
          disabled={loading}
          className="entity-form__input"
          required
        />
      </div>

      <button
        type="submit"
        disabled={loading || !email.trim() || !workspaceId}
        className="entity-form__button"
      >
        {loading ? "Sending..." : "Send Invite"}
      </button>

      {error && <p className="entity-form__error">{error}</p>}
      
      {successData && (
        <div style={{ marginTop: "1rem", padding: "1rem", background: "var(--success-bg)", borderRadius: "var(--radius-sm)", border: "1px solid rgba(0, 214, 143, 0.2)" }}>
          <p style={{ color: "var(--success)", fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.5rem" }}>✅ Invite Created</p>
          {successData.warning && <p style={{ fontSize: "0.8rem", color: "var(--warning)", marginBottom: "0.5rem" }}>{successData.warning}</p>}
          <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Direct Link (in case email fails):</p>
          <input 
            type="text" 
            readOnly 
            value={`${window.location.origin}/invite?token=${successData.token}`}
            className="entity-form__input"
            style={{ marginTop: "0.25rem", padding: "0.4rem", fontSize: "0.75rem", background: "var(--background)" }}
            onClick={(e) => (e.target as HTMLInputElement).select()}
          />
        </div>
      )}
    </form>
  );
}
