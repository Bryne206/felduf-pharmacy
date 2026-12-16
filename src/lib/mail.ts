import nodemailer from "nodemailer";
import type { Order, OrderItem } from "@prisma/client";
import { config } from "./config";
import { formatMoney } from "./money";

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

// Never throws: a mail problem must not break checkout.
export async function sendMail(to: string, subject: string, html: string) {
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
      <table width="100%" cellpadding="6" style="border-top:1px solid rgb(221,221,221)">${rows}
        <tr><td>Delivery</td><td align="right">${formatMoney(order.deliveryMinor)}</td></tr>
        <tr><td><b>Total</b></td><td align="right"><b>${formatMoney(order.totalMinor)}</b></td></tr>
      </table>
      <p><a href="${url}">Track your order</a></p>
      <p style="color:rgb(102,102,102)">${esc(config.name)} · ${esc(config.phone)}</p>
    </div>`;
  await sendMail(order.email, `${headline} – ${order.reference}`, html);
  if (process.env.NOTIFY_EMAIL) {
    await sendMail(
      process.env.NOTIFY_EMAIL,
      `[Store] ${headline} – ${order.reference} (${formatMoney(order.totalMinor)})`,
      html,
    );
  }
}
