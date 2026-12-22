const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

/**
 * Send an email. Returns { ok: true } or { ok: false, error }.
 * Will log error but never throw — email failures should not break flows.
 */
exports.sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.SMTP_USER || process.env.SMTP_PASS === "YOUR_APP_PASSWORD_HERE") {
    console.warn("⚠️ SMTP not configured — skipping email to", to);
    return { ok: false, error: "SMTP not configured" };
  }
  try {
    const info = await getTransporter().sendMail({
      from: `"${process.env.SMTP_FROM_NAME || "BuildHub"}" <${process.env.SMTP_USER}>`,
      to, subject, html, text,
    });
    console.log("✉️ Email sent to", to, "id:", info.messageId);
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    console.error("❌ Email send failed:", err.message);
    return { ok: false, error: err.message };
  }
};

/**
 * Order delivery email — sent when admin marks an order as delivered.
 */
exports.deliveryEmail = ({ orderNumber, fullName, projectName, tier, githubLink, docsLink, zoomLink, supportPhone }) => ({
  subject: `Your ${projectName} project is ready! — Order ${orderNumber}`,
  html: `
    <!doctype html>
    <html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f4f4f5;margin:0;padding:32px 16px;color:#27272a;">
      <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;">
        <div style="background:linear-gradient(135deg,#7c3aed,#4f46e5);padding:28px 32px;color:white;">
          <h1 style="margin:0;font-size:22px;letter-spacing:-0.01em;">BuildHub</h1>
          <p style="margin:4px 0 0;font-size:13px;opacity:.85;">Your project is ready 🎉</p>
        </div>
        <div style="padding:28px 32px;">
          <p style="font-size:15px;margin:0 0 12px;">Hi ${fullName},</p>
          <p style="font-size:14px;line-height:1.6;color:#52525b;margin:0 0 20px;">
            Thanks for your purchase! Your <strong>${projectName}</strong> project (${tier} tier) is delivered. Everything you need is below.
          </p>
          <div style="background:#fafafa;border:1px solid #e4e4e7;border-radius:8px;padding:18px;margin:0 0 20px;">
            <p style="margin:0 0 12px;font-size:12px;color:#71717a;text-transform:uppercase;letter-spacing:.08em;">What you get</p>
            ${githubLink ? `<p style="margin:8px 0;"><a href="${githubLink}" style="color:#4f46e5;text-decoration:none;font-weight:500;">📁 Source code on GitHub →</a></p>` : ""}
            ${docsLink   ? `<p style="margin:8px 0;"><a href="${docsLink}"   style="color:#4f46e5;text-decoration:none;font-weight:500;">📖 Documentation PDF →</a></p>` : ""}
            ${zoomLink   ? `<p style="margin:8px 0;"><a href="${zoomLink}"   style="color:#4f46e5;text-decoration:none;font-weight:500;">📞 Schedule your 1-on-1 call →</a></p>` : ""}
          </div>
          <p style="font-size:13px;color:#71717a;line-height:1.6;margin:0 0 8px;">
            Questions? WhatsApp me at <a href="https://wa.me/91${supportPhone}" style="color:#4f46e5;">+91 ${supportPhone}</a> or just reply to this email.
          </p>
          <p style="font-size:13px;color:#71717a;line-height:1.6;margin:16px 0 0;">— Priyanshu, BuildHub</p>
        </div>
      </div>
      <p style="text-align:center;font-size:11px;color:#a1a1aa;margin:18px 0 0;">Order #${orderNumber}</p>
    </body></html>`,
});

exports.leadConfirmationEmail = ({ name, supportPhone }) => ({
  subject: `Got your inquiry — let's talk soon!`,
  html: `
    <html><body style="font-family:-apple-system,sans-serif;background:#f4f4f5;padding:32px 16px;">
      <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:28px 32px;border:1px solid #e4e4e7;">
        <h2 style="margin:0 0 12px;font-size:20px;">Hi ${name}!</h2>
        <p style="font-size:14px;line-height:1.65;color:#52525b;">
          Thanks for reaching out to BuildHub. I'll personally review your requirements and get back to you within 24 hours.
        </p>
        <p style="font-size:14px;line-height:1.65;color:#52525b;margin:14px 0 0;">
          For anything urgent, WhatsApp me directly at <a href="https://wa.me/91${supportPhone}" style="color:#4f46e5;">+91 ${supportPhone}</a>.
        </p>
        <p style="font-size:13px;color:#71717a;margin:18px 0 0;">— Priyanshu, BuildHub</p>
      </div>
    </body></html>`,
});

exports.adminNewOrderEmail = ({ orderNumber, fullName, email, phone, projectName, tier, amount, paymentMethod }) => ({
  subject: `🛒 New order: ${projectName} (${tier}) — ₹${amount}`,
  html: `
    <div style="font-family:sans-serif;padding:20px;">
      <h2>New order received</h2>
      <table style="border-collapse:collapse;width:100%;max-width:520px;">
        <tr><td style="padding:6px 10px;color:#71717a;">Order</td><td style="padding:6px 10px;font-weight:500;">${orderNumber}</td></tr>
        <tr><td style="padding:6px 10px;color:#71717a;">Project</td><td style="padding:6px 10px;">${projectName}</td></tr>
        <tr><td style="padding:6px 10px;color:#71717a;">Tier</td><td style="padding:6px 10px;">${tier}</td></tr>
        <tr><td style="padding:6px 10px;color:#71717a;">Amount</td><td style="padding:6px 10px;font-weight:500;">₹${amount}</td></tr>
        <tr><td style="padding:6px 10px;color:#71717a;">Payment</td><td style="padding:6px 10px;">${paymentMethod}</td></tr>
        <tr><td style="padding:6px 10px;color:#71717a;">Customer</td><td style="padding:6px 10px;">${fullName}</td></tr>
        <tr><td style="padding:6px 10px;color:#71717a;">Email</td><td style="padding:6px 10px;">${email}</td></tr>
        <tr><td style="padding:6px 10px;color:#71717a;">Phone</td><td style="padding:6px 10px;">${phone || "—"}</td></tr>
      </table>
      <p style="margin-top:18px;color:#52525b;font-size:13px;">Open admin panel to confirm payment and deliver.</p>
    </div>`,
});
