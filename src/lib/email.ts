import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

interface SendInviteOptions {
  email: string;
  workspaceName: string;
  token: string;
}

export async function sendInviteEmail({ email, workspaceName, token }: SendInviteOptions) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY is not set. Skipping email send.");
    return { success: true, fake: true }; // Return fake success for local dev without key
  }

  const inviteLink = `${APP_URL}/invite?token=${token}`;

  try {
    const { data, error } = await resend.emails.send({
      from: "ContentFlow <onboarding@resend.dev>", // Note: Use a verified domain in production
      to: email,
      subject: `You've been invited to ${workspaceName} on ContentFlow`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px;">
          <h2 style="color: #333;">Welcome to ContentFlow!</h2>
          <p style="color: #555; font-size: 16px;">
            You have been invited to collaborate on the workspace <strong>${workspaceName}</strong>.
          </p>
          <div style="margin: 30px 0;">
            <a href="${inviteLink}" style="background-color: #6c5ce7; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Accept Invite
            </a>
          </div>
          <p style="color: #777; font-size: 14px;">
            Or copy and paste this link into your browser: <br/>
            <a href="${inviteLink}" style="color: #6c5ce7;">${inviteLink}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #eaeaea; margin: 20px 0;" />
          <p style="color: #999; font-size: 12px;">
            This invite expires in 7 days. If you did not expect this invitation, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    if (error) {
      console.error("[Email Send Error]", error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (err) {
    console.error("[Email Send Exception]", err);
    return { success: false, error: err };
  }
}
