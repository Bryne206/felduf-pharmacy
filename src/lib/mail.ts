import nodemailer from "nodemailer";
import type { Order, OrderItem } from "@prisma/client";
import { config } from "./config";
import { formatMoney } from "./money";

const PALETTE = {
  brand: "#1F6AD2",
  brandDark: "#164EA0",
  brandSoft: "#E4F0FD",
  accent: "#F6A029",
  accentSoft: "#FFF6E5",
  accentLine: "#FDE3AE",
  ink: "#0F1C32",
  paper: "#F7FAFE",
  card: "#FFFFFF",
  muted: "#5C6C80",
  line: "#DFE6F0",
  gradFrom: "#1B70D8",
  gradMid: "#4BAFEC",
  gradTo: "#40E8FC",
  orangeFrom: "#F8B73D",
  orangeTo: "#F6A029",
};

let transporter: nodemailer.Transporter | null = null;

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

export type SendMailOptions = {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  fromName?: string;
};

// Never throws: a mail problem must not break checkout or quote submission.
export async function sendMail(
  toOrOptions: string | SendMailOptions,
  subjectArg?: string,
  htmlArg?: string,
) {
  const opts: SendMailOptions =
    typeof toOrOptions === "string"
      ? { to: toOrOptions, subject: subjectArg ?? "", html: htmlArg ?? "" }
      : toOrOptions;

  const t = getTransporter();
  if (!t) {
    console.log(`[mail disabled] to=${opts.to} subject="${opts.subject}"`);
    return;
  }

  const baseFrom = process.env.MAIL_FROM ?? config.email;
  const from =
    opts.fromName && !baseFrom.includes("<")
      ? `"${opts.fromName.replace(/"/g, "")}" <${baseFrom}>`
      : baseFrom;

  try {
    await t.sendMail({
      from,
      to: opts.to,
      replyTo: opts.replyTo,
      subject: opts.subject,
      html: opts.html,
    });
  } catch (err) {
    console.error("[mail] failed", err);
  }
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function resolveSiteUrl() {
  const raw =
    config.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  return raw.replace(/\/+$/, "");
}

function renderEmailShell(params: {
  badge: string;
  title: string;
  subtitle?: string;
  bodyHtml: string;
  footerActionLabel: string;
  footerActionHref: string;
}) {
  const siteUrl = resolveSiteUrl();
  const logoUrl = siteUrl ? `${siteUrl}/brand/felduf-logo.png` : "";

  return `
    <div style="background:${PALETTE.paper};padding:28px 12px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:${PALETTE.ink}">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:${PALETTE.card};border:1px solid ${PALETTE.line};border-radius:16px;overflow:hidden;box-shadow:0 8px 24px -8px rgba(23,37,42,0.12)">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(165deg,${PALETTE.gradFrom} 0%,${PALETTE.gradMid} 55%,${PALETTE.gradTo} 100%);padding:22px 24px;color:${PALETTE.card}">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="vertical-align:middle">
                  ${logoUrl
      ? `<div style="display:inline-block;background:${PALETTE.card};padding:8px 12px;border-radius:10px">
                           <img src="${esc(logoUrl)}" alt="${esc(config.name)}" style="display:block;height:28px;width:auto;border:0" />
                         </div>`
      : `<span style="font-size:18px;font-weight:700;color:${PALETTE.card}">${esc(config.name)}</span>`
    }
                </td>
                <td align="right" style="vertical-align:middle">
                  <span style="display:inline-block;background:linear-gradient(135deg,${PALETTE.orangeFrom},${PALETTE.orangeTo});color:${PALETTE.ink};font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:6px 11px;border-radius:999px">
                    ${esc(params.badge)}
                  </span>
                </td>
              </tr>
            </table>
            <div style="margin-top:16px;font-size:22px;font-weight:700;line-height:1.25;color:${PALETTE.card}">
              ${params.title}
            </div>
            ${params.subtitle
      ? `<div style="margin-top:4px;font-size:14px;color:${PALETTE.brandSoft}">${params.subtitle}</div>`
      : ""
    }
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:22px 24px">
            ${params.bodyHtml}
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:${PALETTE.ink};color:${PALETTE.line};padding:16px 24px;font-size:12px">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="vertical-align:middle">
                  <strong style="color:${PALETTE.card}">${esc(config.name)}</strong>
                  <span style="color:${PALETTE.brandSoft}"> · ${esc(config.phone)}</span>
                </td>
                <td align="right" style="vertical-align:middle">
                  <a href="${esc(params.footerActionHref)}" style="display:inline-block;background:${PALETTE.brand};color:${PALETTE.card};text-decoration:none;font-weight:600;padding:7px 12px;border-radius:8px">${esc(params.footerActionLabel)}</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>`;
}

export async function sendOrderEmail(
  order: Order & { items?: OrderItem[] },
  headline: string,
) {
  const siteUrl = resolveSiteUrl();
  const trackUrl = siteUrl ? `${siteUrl}/order/${order.reference}` : `/order/${order.reference}`;
  const rows = (order.items ?? [])
    .map(
      (i) =>
        `<tr>
           <td style="padding:9px 10px;border-bottom:1px solid ${PALETTE.line};color:${PALETTE.ink}">${esc(i.name)} × ${i.quantity}</td>
           <td align="right" style="padding:9px 10px;border-bottom:1px solid ${PALETTE.line};color:${PALETTE.ink};font-weight:600">${formatMoney(i.unitPriceMinor * i.quantity)}</td>
         </tr>`,
    )
    .join("");

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14px;line-height:1.5;color:${PALETTE.muted}">
      Hi <strong style="color:${PALETTE.ink}">${esc(order.customerName)}</strong>, here are the details for order <strong style="color:${PALETTE.brand}">${esc(order.reference)}</strong>.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px;background:${PALETTE.paper};border:1px solid ${PALETTE.line};border-radius:10px;overflow:hidden">
      ${rows}
      <tr>
        <td style="padding:9px 10px;border-bottom:1px solid ${PALETTE.line};color:${PALETTE.muted}">Delivery</td>
        <td align="right" style="padding:9px 10px;border-bottom:1px solid ${PALETTE.line};color:${PALETTE.ink}">${formatMoney(order.deliveryMinor)}</td>
      </tr>
      <tr>
        <td style="padding:11px 10px;background:${PALETTE.brandSoft};font-weight:700;color:${PALETTE.brandDark}">Total</td>
        <td align="right" style="padding:11px 10px;background:${PALETTE.brandSoft};font-weight:700;color:${PALETTE.brandDark}">${formatMoney(order.totalMinor)}</td>
      </tr>
    </table>`;

  const html = renderEmailShell({
    badge: "Order Update",
    title: esc(headline),
    subtitle: `Reference ${esc(order.reference)}`,
    bodyHtml,
    footerActionLabel: "Track Order",
    footerActionHref: trackUrl,
  });

  await sendMail({
    to: order.email,
    subject: `${headline} – ${order.reference}`,
    html,
    fromName: config.name,
    replyTo: config.email,
  });

  if (process.env.NOTIFY_EMAIL) {
    await sendMail({
      to: process.env.NOTIFY_EMAIL,
      subject: `[Store] ${headline} – ${order.reference} (${formatMoney(order.totalMinor)})`,
      html,
      fromName: `${config.name} Orders`,
      replyTo: order.email,
    });
  }
}

export type QuoteEmailPayload = {
  name: string;
  organisation?: string;
  phone: string;
  email?: string;
  quantity?: number;
  message: string;
  productId?: string;
};

export async function sendQuoteNotificationEmail(quote: QuoteEmailPayload) {
  if (!process.env.NOTIFY_EMAIL) return;

  const siteUrl = resolveSiteUrl();
  const quotesAdminUrl = siteUrl ? `${siteUrl}/admin/quotes` : "/admin/quotes";
  const digits = quote.phone.replace(/[^\d]/g, "");
  const orgPart = quote.organisation ? ` (${quote.organisation})` : "";
  const qtyPart = quote.quantity ? ` — Qty: ${quote.quantity}` : "";
  const subject = `Quote Request: ${quote.name}${orgPart}${qtyPart}`;

  const bodyHtml = `
    <div style="background:${PALETTE.brandSoft};border:1px solid ${PALETTE.line};border-radius:10px;padding:11px 14px;margin-bottom:16px;font-size:13px;color:${PALETTE.brandDark}">
      <strong>Requested Quantity:</strong>
      <span style="display:inline-block;margin-left:8px;background:${PALETTE.brand};color:${PALETTE.card};font-weight:700;padding:2px 10px;border-radius:999px">
        ${quote.quantity ? esc(String(quote.quantity)) : "Not specified"}
      </span>
    </div>

    <table width="100%" cellpadding="10" cellspacing="0" style="border-collapse:collapse;font-size:14px;background:${PALETTE.paper};border:1px solid ${PALETTE.line};border-radius:10px">
      <tr>
        <td style="color:${PALETTE.muted};width:145px;border-bottom:1px solid ${PALETTE.line};font-weight:600">Phone / WhatsApp</td>
        <td style="border-bottom:1px solid ${PALETTE.line}">
          <a href="tel:${esc(quote.phone)}" style="color:${PALETTE.brandDark};font-weight:700;text-decoration:none">${esc(quote.phone)}</a>
          ${digits
      ? `&nbsp;&nbsp;<a href="https://wa.me/${digits}" style="display:inline-block;background:${PALETTE.brand};color:${PALETTE.card};font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px;text-decoration:none">WhatsApp</a>`
      : ""
    }
        </td>
      </tr>
      <tr>
        <td style="color:${PALETTE.muted};border-bottom:1px solid ${PALETTE.line};font-weight:600">Email</td>
        <td style="border-bottom:1px solid ${PALETTE.line}">
          ${quote.email
      ? `<a href="mailto:${esc(quote.email)}" style="color:${PALETTE.brand};font-weight:600;text-decoration:none">${esc(quote.email)}</a>`
      : `<span style="color:${PALETTE.muted}">Not provided</span>`
    }
        </td>
      </tr>
      ${quote.productId
      ? `<tr><td style="color:${PALETTE.muted};font-weight:600">Product ID</td><td style="color:${PALETTE.ink}">${esc(quote.productId)}</td></tr>`
      : ""
    }
    </table>

    <div style="margin-top:16px">
      <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${PALETTE.brandDark};margin-bottom:8px">
        Request Details
      </div>
      <div style="white-space:pre-wrap;background:${PALETTE.accentSoft};border-left:4px solid ${PALETTE.accent};border-top:1px solid ${PALETTE.accentLine};border-right:1px solid ${PALETTE.accentLine};border-bottom:1px solid ${PALETTE.accentLine};border-radius:0 10px 10px 0;padding:14px 16px;font-size:14px;line-height:1.6;color:${PALETTE.ink}">${esc(quote.message)}</div>
    </div>`;

  const html = renderEmailShell({
    badge: "New Quote Lead",
    title: esc(quote.name),
    subtitle: quote.organisation ? esc(quote.organisation) : undefined,
    bodyHtml,
    footerActionLabel: "View Quotes",
    footerActionHref: quotesAdminUrl,
  });

  await sendMail({
    to: process.env.NOTIFY_EMAIL,
    subject,
    html,
    fromName: "Felduf Quote Form",
    replyTo: quote.email || undefined,
  });
}