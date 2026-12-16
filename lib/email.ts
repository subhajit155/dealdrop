import { Resend } from "resend";
import { formatCurrency } from "@/lib/utils";

interface SendPriceDropEmailParams {
  to: string;
  productName: string;
  productUrl: string;
  productImageUrl?: string | null;
  oldPrice: number;
  newPrice: number;
  currency: string;
}

export async function sendPriceDropEmail({
  to,
  productName,
  productUrl,
  productImageUrl,
  oldPrice,
  newPrice,
  currency,
}: SendPriceDropEmailParams) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const resend = new Resend(apiKey);
  const from =
    process.env.RESEND_FROM_EMAIL || "DealDrop <onboarding@resend.dev>";
  const dropAmount = oldPrice - newPrice;
  const dropPercent = Math.round((dropAmount / oldPrice) * 100);

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
        <span style="background: #ea580c; color: #fff; font-weight: 700; padding: 4px 10px; border-radius: 999px; font-size: 12px;">PRICE DROP ALERT</span>
        <span style="color: #16a34a; font-weight: 700; font-size: 14px;">-${dropPercent}% OFF</span>
      </div>
      <h2 style="margin: 0 0 12px; color: #0f172a; font-size: 20px;">${productName}</h2>
      ${
        productImageUrl
          ? `<img src="${productImageUrl}" alt="${productName}" style="width: 100%; max-height: 220px; object-fit: contain; border-radius: 8px; background: #f8fafc; margin-bottom: 16px;" />`
          : ""
      }
      <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
        <p style="margin: 0 0 6px; color: #64748b; font-size: 14px;">
          Previous price: <span style="text-decoration: line-through;">${formatCurrency(oldPrice, currency)}</span>
        </p>
        <p style="margin: 0; color: #0f172a; font-size: 24px; font-weight: 700;">
          New price: <span style="color: #ea580c;">${formatCurrency(newPrice, currency)}</span>
        </p>
        <p style="margin: 6px 0 0; color: #16a34a; font-size: 14px; font-weight: 600;">
          You save ${formatCurrency(dropAmount, currency)} (${dropPercent}%)
        </p>
      </div>
      <a href="${productUrl}" style="display: inline-block; background: #ea580c; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600; font-size: 14px;">
        View Product Deal
      </a>
    </div>
  `;

  const { error } = await resend.emails.send({
    from,
    to,
    subject: `Price Drop (-${dropPercent}%): ${productName}`,
    html,
  });

  if (error) {
    return { sent: false, reason: error.message };
  }

  return { sent: true };
}

export async function sendPasswordResetEmail({
  to,
  resetUrl,
}: {
  to: string;
  resetUrl: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const resend = new Resend(apiKey);
  const from =
    process.env.RESEND_FROM_EMAIL || "DealDrop <onboarding@resend.dev>";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <span style="background: #ea580c; color: #fff; font-weight: 700; padding: 4px 10px; border-radius: 999px; font-size: 12px;">DEALDROP</span>
      <h2 style="margin: 16px 0 8px; color: #0f172a; font-size: 20px;">Reset your password</h2>
      <p style="margin: 0 0 20px; color: #475569; font-size: 14px; line-height: 1.5;">
        We received a request to reset your DealDrop password. Click the button below to choose a new password. This link expires in 1 hour.
      </p>
      <a href="${resetUrl}" style="display: inline-block; background: #ea580c; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600; font-size: 14px;">
        Reset Password
      </a>
      <p style="margin: 20px 0 0; color: #94a3b8; font-size: 12px;">
        If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `;

  const { error } = await resend.emails.send({
    from,
    to,
    subject: "Reset your DealDrop password",
    html,
  });

  if (error) {
    return { sent: false, reason: error.message };
  }

  return { sent: true };
}
