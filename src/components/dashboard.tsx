"use client";

import { useState, useEffect, useCallback } from "react";
import VideoUploader from "@/components/video-uploader";
import WorkspaceForm from "@/components/workspace-form";
import ProjectForm from "@/components/project-form";
import InviteForm from "@/components/invite-form";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  role: string;
  isAdmin: boolean;
}

interface VideoRecord {
  id: string;
  fileName: string;
  cloudinaryUrl: string;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  workspaceId: string;
  workspace: { id: string; name: string };
  rawVideo: VideoRecord | null;
  finalVideo: VideoRecord | null;
}

interface Workspace {
  id: string;
  name: string;
  description: string | null;
  clientId: string | null;
  client: { id: string; email: string; name: string | null } | null;
}

interface Invite {
  id: string;
  email: string;
  token: string;
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
  expiresAt: string;
  workspace: { id: string; name: string };
  acceptedBy: { id: string; email: string; name: string | null } | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"upload" | "manage" | "invites">("upload");

  // ── Fetch current user ─────────────────────────────────────────────────────
  const fetchUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
      } else {
        setError(data.error ?? "Failed to load user.");
      }
    } catch {
      setError("Network error fetching user.");
    }
  }, []);

  // ── Fetch projects ─────────────────────────────────────────────────────────
  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/projects");
      const data = await res.json();
      if (res.ok) {
        setProjects(data.projects);
      }
    } catch {
      // Silently fail
    }
  }, []);

  // ── Fetch workspaces (admin only) ──────────────────────────────────────────
  const fetchWorkspaces = useCallback(async () => {
    try {
      const res = await fetch("/api/workspaces");
      const data = await res.json();
      if (res.ok) {
        setWorkspaces(data.workspaces);
      }
    } catch {
      // Silently fail
    }
  }, []);

  // ── Fetch invites (admin only) ─────────────────────────────────────────────
  const fetchInvites = useCallback(async () => {
    try {
      const res = await fetch("/api/invites");
      const data = await res.json();
      if (res.ok) {
        setInvites(data.invites);
      }
    } catch {
      // Silently fail
    }
  }, []);

  // ── Revoke invite (admin only) ─────────────────────────────────────────────
  const handleRevokeInvite = async (inviteId: string) => {
    if (!confirm("Are you sure you want to revoke this invite?")) return;
    try {
      const res = await fetch("/api/invites/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteId }),
      });
      if (res.ok) {
        fetchInvites();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to revoke invite");
      }
    } catch (err) {
      alert("Network error revoking invite");
    }
  };

  // ── Initial load ───────────────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      // Sync Clerk user to our DB first (creates record if missing)
      try {
        await fetch("/api/auth/sync", { method: "POST" });
      } catch {
        // If sync fails, fetchUser will surface the real error
      }
      await fetchUser();
      setLoading(false);
    };
    init();
  }, [fetchUser]);

  useEffect(() => {
    if (!user) return;
    fetchProjects();
    if (user.isAdmin) {
      fetchWorkspaces();
      fetchInvites();
    }
  }, [user, fetchProjects, fetchWorkspaces, fetchInvites]);

  // ── Loading / Error states ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="dashboard__loading">
        <div className="dashboard__spinner" />
        <p>Loading your dashboard…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard__error">
        <p className="dashboard__error-icon">⚠️</p>
        <p>{error}</p>
        <p className="dashboard__error-hint">
          Make sure you are signed in and your user is synced to the database.
        </p>
      </div>
    );
  }

  if (!user) return null;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dashboard__header">
        <div className="dashboard__header-info">
          <h1 className="dashboard__title">ContentFlow</h1>
          <span
            className={`dashboard__badge ${
              user.isAdmin
                ? "dashboard__badge--admin"
                : "dashboard__badge--client"
            }`}
          >
            {user.isAdmin ? "ADMIN" : "CLIENT"}
          </span>
        </div>
        <p className="dashboard__subtitle">
          Signed in as <strong>{user.email}</strong>
          {user.name && <> &middot; {user.name}</>}
        </p>
      </div>

      {/* Tabs (admin only) */}
      {user.isAdmin && (
        <div className="dashboard__tabs">
          <button
            className={`dashboard__tab ${
              activeTab === "upload" ? "dashboard__tab--active" : ""
            }`}
            onClick={() => setActiveTab("upload")}
          >
            📤 Upload &amp; Test
          </button>
          <button
            className={`dashboard__tab ${
              activeTab === "manage" ? "dashboard__tab--active" : ""
            }`}
            onClick={() => setActiveTab("manage")}
          >
            🗂️ Manage Workspaces & Projects
          </button>
          <button
            className={`dashboard__tab ${
              activeTab === "invites" ? "dashboard__tab--active" : ""
            }`}
            onClick={() => setActiveTab("invites")}
          >
            ✉️ Invites
          </button>
        </div>
      )}

      {/* ── MANAGE TAB (admin) ──────────────────────────────────────────────── */}
      {user.isAdmin && activeTab === "manage" && (
        <div className="dashboard__section">
          <div className="dashboard__grid">
            <WorkspaceForm
              onCreated={(ws) => {
                setWorkspaces((prev) => [ws as any, ...prev]);
              }}
            />
            <ProjectForm
              workspaces={workspaces.map((w) => ({ id: w.id, name: w.name }))}
              onCreated={() => fetchProjects()}
            />
          </div>

          {/* Workspaces list */}
          <div className="dashboard__list-section">
            <h3 className="dashboard__list-title">
              Workspaces ({workspaces.length})
            </h3>
            {workspaces.length === 0 ? (
              <p className="dashboard__empty">
                No workspaces yet. Create one above.
              </p>
            ) : (
              <div className="dashboard__card-grid">
                {workspaces.map((ws) => (
                  <div key={ws.id} className="dashboard__card">
                    <p className="dashboard__card-name">{ws.name}</p>
                    <p className="dashboard__card-id">ID: {ws.id}</p>
                    {ws.description && (
                      <p className="dashboard__card-desc">{ws.description}</p>
                    )}
                    <div style={{ marginTop: "0.5rem", fontSize: "0.8rem" }}>
                      <span className="project-card__dot" style={{ display: "inline-block", marginRight: "6px", background: ws.client ? "var(--success)" : "var(--text-muted)" }}></span>
                      Client: {ws.client ? ws.client.email : "Unassigned"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── INVITES TAB (admin) ─────────────────────────────────────────────── */}
      {user.isAdmin && activeTab === "invites" && (
        <div className="dashboard__section">
          <div className="dashboard__grid">
            <InviteForm
              workspaces={workspaces.map((w) => ({ id: w.id, name: w.name }))}
              onInvited={() => fetchInvites()}
            />
          </div>

          <div className="dashboard__list-section">
            <h3 className="dashboard__list-title">
              Sent Invites ({invites.length})
            </h3>
            {invites.length === 0 ? (
              <p className="dashboard__empty">No invites sent yet.</p>
            ) : (
              <div className="dashboard__card-grid">
                {invites.map((invite) => (
                  <div key={invite.id} className="dashboard__card">
                    <div className="project-card__header">
                      <p className="dashboard__card-name">{invite.email}</p>
                      <span className="project-card__status" style={{ 
                        background: invite.status === "PENDING" ? "var(--warning)" : 
                                    invite.status === "ACCEPTED" ? "var(--success)" : 
                                    "var(--text-muted)",
                        color: invite.status === "PENDING" ? "#000" : "#fff" 
                      }}>
                        {invite.status}
                      </span>
                    </div>
                    <p className="dashboard__card-desc">Workspace: {invite.workspace.name}</p>
                    
                    {invite.status === "PENDING" && (
                      <div style={{ marginTop: "1rem" }}>
                        <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)", marginBottom: "0.25rem" }}>Direct Link:</p>
                        <input 
                          type="text" 
                          readOnly 
                          value={`${window.location.origin}/invite?token=${invite.token}`}
                          className="entity-form__input"
                          style={{ padding: "0.4rem", fontSize: "0.7rem", background: "var(--background)" }}
                          onClick={(e) => (e.target as HTMLInputElement).select()}
                        />
                        <button 
                          onClick={() => handleRevokeInvite(invite.id)}
                          style={{ marginTop: "0.5rem", padding: "0.3rem 0.6rem", fontSize: "0.75rem", color: "var(--error)", background: "transparent", border: "1px solid var(--error)", borderRadius: "4px", cursor: "pointer" }}
                        >
                          Revoke Invite
                        </button>
                      </div>
                    )}
                    
                    {invite.status === "ACCEPTED" && invite.acceptedBy && (
                      <p className="dashboard__card-desc" style={{ marginTop: "0.5rem", color: "var(--success)" }}>
                        Accepted by: {invite.acceptedBy.name || invite.acceptedBy.email}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── UPLOAD TAB ──────────────────────────────────────────────────────── */}
      {(activeTab === "upload" || !user.isAdmin) && (
        <div className="dashboard__section">
          <h2 className="dashboard__section-title">
            Projects ({projects.length})
          </h2>

          {projects.length === 0 ? (
            <div className="dashboard__empty-state">
              <p className="dashboard__empty-state-icon">📁</p>
              <p>No projects found.</p>
              {user.isAdmin ? (
                <p>
                  Switch to the <strong>Manage</strong> tab to create a
                  workspace and project first.
                </p>
              ) : (
                <p>
                  Ask your admin to create a workspace and project for you.
                </p>
              )}
            </div>
          ) : (
            <div className="dashboard__projects">
              {projects.map((project) => (
                <div key={project.id} className="project-card">
                  <div className="project-card__header">
                    <h3 className="project-card__name">{project.name}</h3>
                    <span className="project-card__status">
                      {project.status}
                    </span>
                  </div>
                  <p className="project-card__meta">
                    Workspace: {project.workspace.name} &middot; ID:{" "}
                    {project.id}
                  </p>
                  {project.description && (
                    <p className="project-card__desc">{project.description}</p>
                  )}

                  {/* Existing videos */}
                  <div className="project-card__videos">
                    <div className="project-card__video-status">
                      <span
                        className={`project-card__dot ${
                          project.rawVideo
                            ? "project-card__dot--uploaded"
                            : "project-card__dot--missing"
                        }`}
                      />
                      Raw Video:{" "}
                      {project.rawVideo
                        ? project.rawVideo.fileName
                        : "Not uploaded"}
                    </div>
                    <div className="project-card__video-status">
                      <span
                        className={`project-card__dot ${
                          project.finalVideo
                            ? "project-card__dot--uploaded"
                            : "project-card__dot--missing"
                        }`}
                      />
                      Final Video:{" "}
                      {project.finalVideo
                        ? project.finalVideo.fileName
                        : "Not uploaded"}
                    </div>
                  </div>

                  {/* Upload sections */}
                  <div className="project-card__uploaders">
                    <VideoUploader
                      projectId={project.id}
                      projectName={project.name}
                      type="raw"
                    />
                    <VideoUploader
                      projectId={project.id}
                      projectName={project.name}
                      type="final"
                      disabled={!user.isAdmin}
                    />
                  </div>

                  {/* Refresh button after upload */}
                  <button
                    className="project-card__refresh"
                    onClick={fetchProjects}
                  >
                    🔄 Refresh project data
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
