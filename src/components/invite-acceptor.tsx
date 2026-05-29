"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";

export default function InviteAcceptor({ token }: { token: string }) {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      // Must be signed in to accept. If they just signed up, Clerk handles the redirect flow.
      // We will show a message instructing them to sign in.
      setLoading(false);
      return;
    }

    const acceptInvite = async () => {
      try {
        setLoading(true);
        // Ensure user is synced first
        await fetch("/api/auth/sync", { method: "POST" });

        const res = await fetch("/api/invites/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const data = await res.json();
        
        if (!res.ok) {
          setError(data.error || "Failed to accept invite.");
        } else {
          setSuccess(true);
          setWorkspaceName(data.workspace.name);
        }
      } catch (err) {
        setError("Network error accepting invite.");
      } finally {
        setLoading(false);
      }
    };

    acceptInvite();
  }, [isLoaded, isSignedIn, token]);

  if (!isLoaded || loading) {
    return (
      <div className="invite-acceptor">
        <div className="dashboard__spinner" style={{ margin: "0 auto 1rem" }} />
        <p style={{ textAlign: "center", color: "var(--text-secondary)" }}>
          Processing your invitation...
        </p>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="invite-acceptor">
        <h2 style={{ marginBottom: "1rem", color: "var(--text-primary)" }}>Sign In Required</h2>
        <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
          You must be signed in to accept this workspace invitation. 
          Please use the button in the top right to sign in or create an account, 
          then return to this page.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="invite-acceptor" style={{ borderColor: "var(--error)" }}>
        <p style={{ fontSize: "2.5rem", textAlign: "center", marginBottom: "1rem" }}>❌</p>
        <h2 style={{ textAlign: "center", color: "var(--error)", marginBottom: "1rem" }}>
          Invite Invalid
        </h2>
        <p style={{ textAlign: "center", color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
          {error}
        </p>
        <button 
          onClick={() => router.push("/")}
          className="entity-form__button"
          style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-primary)" }}
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="invite-acceptor" style={{ borderColor: "var(--success)" }}>
        <p style={{ fontSize: "2.5rem", textAlign: "center", marginBottom: "1rem" }}>✅</p>
        <h2 style={{ textAlign: "center", color: "var(--success)", marginBottom: "1rem" }}>
          Invite Accepted!
        </h2>
        <p style={{ textAlign: "center", color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
          You are now collaborating on <strong>{workspaceName}</strong>.
        </p>
        <button 
          onClick={() => router.push("/")}
          className="entity-form__button"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  return null;
}
