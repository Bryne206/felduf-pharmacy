import nodemailer from "nodemailer";
import type { Order, OrderItem } from "@prisma/client";
import { config } from "./config";
import { formatMoney } from "./money";

type Transporter = ReturnType<typeof nodemailer.createTransport>;
let transporter: Transporter | null = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  return transporter;
}

// Never throws: a mail problem must not break checkout.
export async function sendMail(
  to: string,
  subject: string,
  html: string,
  replyTo?: string,
) {
  const t = getTransporter();
  if (!t) {
    console.log(`[mail disabled] to=${to} subject="${subject}"`);
    return;
  }
  try {
    await t.sendMail({
      from: process.env.MAIL_FROM ?? config.email,
      to,
      subject,
      html,
      ...(replyTo ? { replyTo } : {}),
    });
  } catch (err) {
    console.error("[mail] failed", err);
  }
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sendOrderEmail(
  order: Order & { items?: OrderItem[] },
  headline: string,
) {
  const rows = (order.items ?? [])
    .map(
      (i) =>
        `<tr><td>${esc(i.name)} × ${i.quantity}</td><td align="right">${formatMoney(i.unitPriceMinor * i.quantity)}</td></tr>`,
    )
    .join("");
  const url = `${config.siteUrl}/order/${order.reference}`;
  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto">
      <h2>${esc(headline)}</h2>
      <p>Hi ${esc(order.customerName)}, here is your order <b>${order.reference}</b>.</p>
      <table width="100%" cellpadding="6" style="border-top:1px solid #ddd">${rows}
        <tr><td>Delivery</td><td align="right">${formatMoney(order.deliveryMinor)}</td></tr>
        <tr><td><b>Total</b></td><td align="right"><b>${formatMoney(order.totalMinor)}</b></td></tr>
      </table>
      <p><a href="${url}">Track your order</a></p>
      <p style="color:#666">${esc(config.name)} · ${esc(config.phone)}</p>
    </div>`;
  await sendMail(order.email, `${headline} – ${order.reference}`, html);
  if (process.env.NOTIFY_EMAIL) {
    await sendMail(
      process.env.NOTIFY_EMAIL,
      `[Store] ${headline} – ${order.reference} (${formatMoney(order.totalMinor)})`,
      `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;padding:10px 12px;background:#FFF7E6;border-radius:8px;font-size:13px">Shop copy. The customer was sent this email at <b>${esc(order.email)}</b> (${esc(order.paymentMethod.replaceAll("_", " ").toLowerCase())}).</div>${html}`,
    );
  }
}

// A plain notice to the pharmacy (NOTIFY_EMAIL), e.g. "refund needed".
export async function sendAdminAlert(subject: string, text: string) {
  console.error(`[alert] ${subject}: ${text}`);
  if (!process.env.NOTIFY_EMAIL) return;
  await sendMail(
    process.env.NOTIFY_EMAIL,
    `[Store] ${subject}`,
    `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto"><h2>${esc(subject)}</h2><p>${esc(text)}</p></div>`,
  );
}

// Ghana numbers: 0593827862 -> 233593827862, so wa.me links work.
function intlPhone(phone: string) {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("233")) return d;
  if (d.startsWith("0")) return `233${d.slice(1)}`;
  return d;
}

type QuoteMail = {
  name: string;
  organisation?: string | null;
  phone: string;
  email?: string | null;
  message: string;
  quantity?: number | null;
  productName?: string | null;
};

// A readable quote notification for the pharmacy, with one-tap reply buttons.
export async function sendQuoteEmail(q: QuoteMail) {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;

  const intl = intlPhone(q.phone);
  const waText = `Hello ${q.name}, this is ${config.name}. Thank you for your quote request.`;
  const button = (href: string, label: string, primary = false) =>
    `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 18px;border-radius:8px;font-weight:600;font-size:14px;text-decoration:none;${primary
      ? "background:rgb(31,106,210);color:rgb(255,255,255)"
      : "background:rgb(255,255,255);color:rgb(31,106,210);border:1px solid rgb(31,106,210)"
    }">${label}</a>`;
  const row = (label: string, value: string) =>
    `<tr><td style="padding:8px 0;color:rgb(110,118,130);width:120px;vertical-align:top">${label}</td><td style="padding:8px 0;font-weight:600">${value}</td></tr>`;

  const who = q.organisation ? `${q.name} (${q.organisation})` : q.name;
  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:560px;margin:auto;color:rgb(24,33,48)">
      <div style="background:rgb(16,34,66);color:rgb(255,255,255);padding:20px 24px;border-radius:12px 12px 0 0">
        <div style="font-size:13px;opacity:.8">${esc(config.name)}</div>
        <div style="font-size:20px;font-weight:700;margin-top:4px">New quote request</div>
      </div>
      <div style="border:1px solid rgb(225,228,233);border-top:0;border-radius:0 0 12px 12px;padding:20px 24px">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px">
          ${row("From", esc(q.name))}
          ${q.organisation ? row("Organisation", esc(q.organisation)) : ""}
          ${row("Phone", `<a href="tel:${esc(q.phone)}" style="color:rgb(31,106,210)">${esc(q.phone)}</a>`)}
          ${q.email ? row("Email", `<a href="mailto:${esc(q.email)}" style="color:rgb(31,106,210)">${esc(q.email)}</a>`) : ""}
          ${q.productName ? row("Product", esc(q.productName)) : ""}
          ${q.quantity ? row("Quantity", String(q.quantity)) : ""}
        </table>
        <div style="margin-top:16px;padding:14px 16px;background:rgb(244,246,249);border-radius:8px;font-size:15px;line-height:1.5;white-space:pre-wrap">${esc(q.message)}</div>
        <div style="margin-top:20px">
          ${button(`https://wa.me/${intl}?text=${encodeURIComponent(waText)}`, "Reply on WhatsApp", true)}
          ${button(`tel:${esc(q.phone)}`, "Call")}
          ${q.email ? button(`mailto:${esc(q.email)}`, "Reply by email") : ""}
          ${button(`${config.siteUrl}/admin/quotes`, "Open in admin")}
        </div>
      </div>
    </div>`;

  await sendMail(
    to,
    `Quote request: ${q.quantity ? `${q.quantity} × ` : ""}${q.productName ?? "equipment"} · ${who}`,
    html,
    q.email || undefined,
  );
}
