const nodemailer = require("nodemailer");
const { getConfig } = require("../config/env");
const { escapeHtml, stripHeaderBreaks } = require("../utils/sanitize");

let cachedTransporter = null;

function getTransporter() {
  const { smtp } = getConfig();
  if (!smtp.enabled) return null;

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });
  }
  return cachedTransporter;
}

async function verifyEmailService() {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[email] SMTP not configured. Contact messages will be stored in MongoDB only.");
    return false;
  }

  try {
    await transporter.verify();
    console.log("[email] SMTP connection verified");
    return true;
  } catch (error) {
    console.error("[email] SMTP verification failed:", error.message);
    return false;
  }
}

function buildNotificationHtml({ name, email, subject, message }) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

  return `
    <div style="font-family:Arial,sans-serif;background:#0f121c;color:#f4f6fb;padding:24px;border-radius:10px;max-width:600px;">
      <h2 style="margin:0 0 16px;color:#55d6d0;">New Portfolio Contact Message</h2>
      <p style="margin:6px 0;"><strong>Name:</strong> ${safeName}</p>
      <p style="margin:6px 0;"><strong>Email:</strong> ${safeEmail}</p>
      <p style="margin:6px 0;"><strong>Subject:</strong> ${safeSubject}</p>
      <hr style="border:0;border-top:1px solid #252c3c;margin:18px 0;" />
      <p style="margin:0;line-height:1.6;color:#d6dcea;">${safeMessage}</p>
    </div>
  `.trim();
}

function buildAutoReplyHtml({ name, subject }) {
  return `
    <div style="font-family:Arial,sans-serif;color:#1f2937;max-width:560px;line-height:1.6;">
      <h2 style="margin:0 0 12px;">Thanks for reaching out, ${escapeHtml(name)}!</h2>
      <p>Your message regarding <strong>${escapeHtml(subject)}</strong> has been received and saved.</p>
      <p>I will review it and get back to you as soon as possible.</p>
      <p style="margin-top:20px;color:#6b7280;font-size:13px;">This is an automated confirmation from the portfolio contact service.</p>
    </div>
  `.trim();
}

async function sendContactEmail({ name, email, subject, message }) {
  const { smtp } = getConfig();
  const transporter = getTransporter();
  if (!transporter) return { sent: false, autoReplySent: false };

  const cleanName = stripHeaderBreaks(name);
  const cleanEmail = stripHeaderBreaks(email);
  const cleanSubject = stripHeaderBreaks(subject);

  await transporter.sendMail({
    from: `"Portfolio Contact" <${smtp.from}>`,
    to: smtp.receiver,
    replyTo: `${cleanName} <${cleanEmail}>`,
    subject: `Portfolio contact: ${cleanSubject}`,
    text: `Name: ${cleanName}\nEmail: ${cleanEmail}\nSubject: ${cleanSubject}\n\n${message}`,
    html: buildNotificationHtml({ name: cleanName, email: cleanEmail, subject: cleanSubject, message })
  });

  let autoReplySent = false;
  if (smtp.autoReply) {
    try {
      await transporter.sendMail({
        from: `"Portfolio" <${smtp.from}>`,
        to: cleanEmail,
        subject: `Re: ${cleanSubject}`,
        text: `Hi ${cleanName},\n\nThanks for reaching out! Your message regarding "${cleanSubject}" has been received and I will reply shortly.`,
        html: buildAutoReplyHtml({ name: cleanName, subject: cleanSubject })
      });
      autoReplySent = true;
    } catch (replyError) {
      console.error("[email] Auto-reply failed:", replyError.message);
    }
  }

  return { sent: true, autoReplySent };
}

module.exports = { sendContactEmail, verifyEmailService };
