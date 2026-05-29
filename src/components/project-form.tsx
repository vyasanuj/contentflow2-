"use client";

import { useState, useCallback } from "react";

interface Project {
  id: string;
  name: string;
  description: string | null;
  workspaceId: string;
}

interface ProjectFormProps {
  workspaces: { id: string; name: string }[];
  onCreated: (project: Project) => void;
}

export default function ProjectForm({ workspaces, onCreated }: ProjectFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!name.trim() || !workspaceId) return;

      setLoading(true);
      setError("");

      try {
        const res = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim() || null,
            workspaceId,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error ?? "Failed to create project.");
        } else {
          onCreated(data.project);
          setName("");
          setDescription("");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error.");
      } finally {
        setLoading(false);
      }
    },
    [name, description, workspaceId, onCreated]
  );

  return (
    <form onSubmit={handleSubmit} className="entity-form">
      <h3 className="entity-form__title">➕ Create Project</h3>

      <div className="entity-form__field">
        <label htmlFor="proj-ws" className="entity-form__label">
          Workspace
        </label>
        <select
          id="proj-ws"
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
        <label htmlFor="proj-name" className="entity-form__label">
          Project Name
        </label>
        <input
          id="proj-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Product Launch Reel"
          disabled={loading}
          className="entity-form__input"
          required
        />
      </div>

      <div className="entity-form__field">
        <label htmlFor="proj-desc" className="entity-form__label">
          Description (optional)
        </label>
        <input
          id="proj-desc"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. 30s reel for Instagram"
          disabled={loading}
          className="entity-form__input"
        />
      </div>

      <button
        type="submit"
        disabled={loading || !name.trim() || !workspaceId}
        className="entity-form__button"
      >
        {loading ? "Creating…" : "Create Project"}
      </button>
      {error && <p className="entity-form__error">{error}</p>}
    </form>
  );
}
