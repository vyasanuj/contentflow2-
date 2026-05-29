"use client";

import { useState, useCallback } from "react";

interface Workspace {
  id: string;
  name: string;
  description: string | null;
}

interface WorkspaceFormProps {
  onCreated: (ws: Workspace) => void;
}

export default function WorkspaceForm({ onCreated }: WorkspaceFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!name.trim()) return;

      setLoading(true);
      setError("");

      try {
        const res = await fetch("/api/workspaces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), description: description.trim() || null }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error ?? "Failed to create workspace.");
        } else {
          onCreated(data.workspace);
          setName("");
          setDescription("");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error.");
      } finally {
        setLoading(false);
      }
    },
    [name, description, onCreated]
  );

  return (
    <form onSubmit={handleSubmit} className="entity-form">
      <h3 className="entity-form__title">➕ Create Workspace</h3>
      <div className="entity-form__field">
        <label htmlFor="ws-name" className="entity-form__label">
          Name
        </label>
        <input
          id="ws-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Client Alpha"
          disabled={loading}
          className="entity-form__input"
          required
        />
      </div>
      <div className="entity-form__field">
        <label htmlFor="ws-desc" className="entity-form__label">
          Description (optional)
        </label>
        <input
          id="ws-desc"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Social media content for Alpha"
          disabled={loading}
          className="entity-form__input"
        />
      </div>
      <button type="submit" disabled={loading || !name.trim()} className="entity-form__button">
        {loading ? "Creating…" : "Create Workspace"}
      </button>
      {error && <p className="entity-form__error">{error}</p>}
    </form>
  );
}
