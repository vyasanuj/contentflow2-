import InviteAcceptor from "@/components/invite-acceptor";
import { Suspense } from "react";

export default async function InvitePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const token = typeof resolvedParams.token === "string" ? resolvedParams.token : null;

  if (!token) {
    return (
      <div className="invite-acceptor" style={{ borderColor: "var(--error)" }}>
        <h2 style={{ textAlign: "center", color: "var(--error)", marginBottom: "1rem" }}>
          Invalid Link
        </h2>
        <p style={{ textAlign: "center", color: "var(--text-secondary)" }}>
          No invite token was provided in the URL.
        </p>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="dashboard__loading"><div className="dashboard__spinner" /></div>}>
      <InviteAcceptor token={token} />
    </Suspense>
  );
}
