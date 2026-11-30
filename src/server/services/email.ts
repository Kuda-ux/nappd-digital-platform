import { Resend } from "resend";

/**
 * Transactional email service.
 * When RESEND_API_KEY is absent (local dev / unconfigured), messages are
 * logged instead of sent — never pretend an email was delivered.
 */

type EmailTemplate =
  | "email-verification"
  | "password-reset"
  | "membership-received"
  | "membership-approved"
  | "membership-declined"
  | "membership-info-requested"
  | "event-confirmation"
  | "event-reminder"
  | "event-cancelled"
  | "donation-receipt"
  | "staff-invitation"
  | "enquiry-acknowledgement"
  | "newsletter-confirmation";

export async function sendEmail(opts: {
  to: string;
  template: EmailTemplate;
  props: Record<string, unknown>;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "NAPPD <noreply@localhost>";

  if (!apiKey) {
    // Development fallback — record intent without sending
    console.info(
      `[email:dev] template=${opts.template} to=${opts.to} subject-pending`
    );
    return { sent: false as const, reason: "no_api_key" as const };
  }

  const resend = new Resend(apiKey);
  const { subject, html, text } = renderTemplate(opts.template, opts.props);

  const result = await resend.emails.send({
    from,
    to: opts.to,
    subject,
    html,
    text,
  });

  if (result.error) {
    console.error(`[email] send failed for ${opts.template}:`, result.error);
    return { sent: false as const, reason: "provider_error" as const };
  }
  return { sent: true as const, id: result.data?.id };
}

function renderTemplate(template: EmailTemplate, props: Record<string, unknown>) {
  const name = String(props.name ?? "there");
  const url = String(props.url ?? "");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "";

  const subjects: Record<EmailTemplate, string> = {
    "email-verification": "Verify your NAPPD account",
    "password-reset": "Reset your NAPPD password",
    "membership-received": "We received your NAPPD membership application",
    "membership-approved": "Your NAPPD membership has been approved",
    "membership-declined": "Update on your NAPPD membership application",
    "membership-info-requested": "More information needed for your NAPPD application",
    "event-confirmation": "Your NAPPD event registration is confirmed",
    "event-reminder": "Reminder: your upcoming NAPPD event",
    "event-cancelled": "NAPPD event update",
    "donation-receipt": "Thank you — your NAPPD donation receipt",
    "staff-invitation": "You've been invited to the NAPPD staff portal",
    "enquiry-acknowledgement": "We received your enquiry — NAPPD",
    "newsletter-confirmation": "Confirm your NAPPD newsletter subscription",
  };

  const bodies: Record<EmailTemplate, string> = {
    "email-verification": `<p>Hi ${name},</p><p>Please verify your email address to activate your NAPPD account.</p><p><a href="${url}">Verify email address</a></p>`,
    "password-reset": `<p>Hi ${name},</p><p>We received a request to reset your password.</p><p><a href="${url}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    "membership-received": `<p>Hi ${name},</p><p>Thank you for applying for NAPPD membership. Your application reference is <strong>${String(props.reference ?? "")}</strong>.</p><p>Our team will review it and contact you with an outcome.</p>`,
    "membership-approved": `<p>Hi ${name},</p><p>Welcome to NAPPD. Your membership application has been approved.</p><p>Membership number: <strong>${String(props.memberNumber ?? "")}</strong></p><p><a href="${base}/member">Access your member portal</a></p>`,
    "membership-declined": `<p>Hi ${name},</p><p>Thank you for your interest in NAPPD membership. After review, we are unable to approve your application at this time.</p><p>You are welcome to contact us if you believe this decision should be reconsidered.</p>`,
    "membership-info-requested": `<p>Hi ${name},</p><p>We need a little more information to complete review of your NAPPD membership application.</p><p>${String(props.note ?? "")}</p>`,
    "event-confirmation": `<p>Hi ${name},</p><p>Your registration for <strong>${String(props.eventTitle ?? "the event")}</strong> is confirmed.</p><p>Date: ${String(props.eventDate ?? "")}</p>`,
    "event-reminder": `<p>Hi ${name},</p><p>This is a reminder about <strong>${String(props.eventTitle ?? "your event")}</strong> on ${String(props.eventDate ?? "")}.</p>`,
    "event-cancelled": `<p>Hi ${name},</p><p>There is an update regarding <strong>${String(props.eventTitle ?? "an event")}</strong>. Please check the events page for details.</p>`,
    "donation-receipt": `<p>Dear ${name},</p><p>Thank you for your generous support of NAPPD. Your donation of <strong>${String(props.amount ?? "")}</strong> has been received.</p><p>Receipt number: <strong>${String(props.receiptNumber ?? "")}</strong></p>`,
    "staff-invitation": `<p>Hi ${name},</p><p>You have been invited to join the NAPPD organisational portal.</p><p><a href="${url}">Accept invitation</a></p>`,
    "enquiry-acknowledgement": `<p>Hi ${name},</p><p>Thank you for contacting NAPPD. We have received your enquiry and will respond as soon as possible.</p><p>Reference: ${String(props.reference ?? "")}</p>`,
    "newsletter-confirmation": `<p>Hi ${name},</p><p>Please confirm your subscription to NAPPD news and updates.</p><p><a href="${url}">Confirm subscription</a></p>`,
  };

  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#142824">${bodies[template]}<hr style="border:none;border-top:1px solid #d4ddd6;margin:24px 0"><p style="font-size:12px;color:#52635c">National Association of Persons with Psychosocial Disabilities (NAPPD), Zimbabwe. <a href="${base}/privacy">Privacy</a> · <a href="${base}/accessibility">Accessibility</a></p></body></html>`;

  return { subject: subjects[template], html, text: bodies[template].replace(/<[^>]+>/g, "") };
}
