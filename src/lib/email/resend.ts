import { Resend } from "resend";
import { WorkloadReportResult } from "../models/types";

export interface SendReportEmailResult {
  sent: boolean;
  messageId?: string;
  skippedReason?: string;
}

function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

export async function sendReportEmail(params: {
  to: string;
  reportUrl: string;
  result: WorkloadReportResult;
  wantsPriceAlerts: boolean;
  wantsMeterlineCall: boolean;
}): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      skippedReason: "RESEND_API_KEY not configured",
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "TokenMeter <onboarding@resend.dev>";

  const resend = new Resend(apiKey);
  const { totals, isAlreadyEfficient, savingsBand } = params.result;

  const subject = isAlreadyEfficient
    ? `Your TokenMeter LLM Audit: Already Lean (${formatUsd(totals.currentMonthlySpend)}/mo)`
    : `Your TokenMeter LLM Audit: Save ${formatUsd(totals.annualSavings)}/year`;

  const meterlineNote =
    savingsBand === "high"
      ? `<p style="margin:16px 0;padding:12px 16px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;color:#065f46;">
          <strong>High-Savings Workload (${formatUsd(totals.monthlySavings)}/mo list savings):</strong>
          Adding Meterline's flat 20% committed capacity discount lowers spend further to
          <strong>${formatUsd(totals.meterlineMonthlySpend)}/mo</strong>
          (${formatUsd(totals.totalAnnualSavingsWithMeterline)}/year total savings).
          ${params.wantsMeterlineCall ? "Our team will reach out shortly to schedule your 15-minute architecture review." : ""}
         </p>`
      : "";

  const alertNote = params.wantsPriceAlerts
    ? `<p style="color:#3f3f46;font-size:14px;">Price-drop alerts are enabled for your stack — we will notify you if provider rates fall for your models.</p>`
    : "";

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#09090b;background:#ffffff;">
      <p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6366f1;font-weight:700;margin:0 0 8px;">TokenMeter by Meterline</p>
      <h1 style="font-size:24px;margin:0 0 16px;">Your LLM Cost Optimization Report</h1>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
        <tr>
          <td style="padding:12px;border:1px solid #e4e4e7;border-radius:6px;">
            <div style="font-size:12px;color:#71717a;">Current Spend</div>
            <div style="font-size:20px;font-weight:700;">${formatUsd(totals.currentMonthlySpend)}/mo</div>
          </td>
          <td style="padding:12px;border:1px solid #e4e4e7;">
            <div style="font-size:12px;color:#71717a;">Optimized Spend</div>
            <div style="font-size:20px;font-weight:700;">${formatUsd(totals.optimisedMonthlySpend)}/mo</div>
          </td>
          <td style="padding:12px;border:1px solid #e4e4e7;background:#f0fdf4;">
            <div style="font-size:12px;color:#166534;">Annual Savings</div>
            <div style="font-size:20px;font-weight:700;color:#15803d;">${formatUsd(totals.annualSavings)}/yr</div>
          </td>
        </tr>
      </table>
      ${meterlineNote}
      ${alertNote}
      <p style="margin:24px 0;">
        <a href="${params.reportUrl}" style="display:inline-block;background:#09090b;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">
          Open Shareable Report
        </a>
      </p>
      <p style="font-size:12px;color:#71717a;">
        Public share link (email &amp; company name stripped): <a href="${params.reportUrl}">${params.reportUrl}</a>
      </p>
    </div>
  `;

  const text = [
    "TokenMeter by Meterline — LLM Cost Optimization Report",
    `Current Spend: ${formatUsd(totals.currentMonthlySpend)}/mo`,
    `Optimized Spend: ${formatUsd(totals.optimisedMonthlySpend)}/mo`,
    `Annual Savings: ${formatUsd(totals.annualSavings)}/yr`,
    `View shareable report: ${params.reportUrl}`,
  ].join("\n");

  try {
    const response = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html,
      text,
    });

    if (response.error) {
      return {
        sent: false,
        skippedReason: response.error.message,
      };
    }

    return {
      sent: true,
      messageId: response.data?.id,
    };
  } catch (err) {
    return {
      sent: false,
      skippedReason: err instanceof Error ? err.message : "Failed to send email",
    };
  }
}

export async function sendPriceChangeAlertEmail(params: {
  to: string;
  reportUrl: string;
  previousMonthlySavings: number;
  newMonthlySavings: number;
  newAnnualSavings: number;
}): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      skippedReason: "RESEND_API_KEY not configured",
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "TokenMeter <onboarding@resend.dev>";

  const resend = new Resend(apiKey);
  const subject = `TokenMeter Price Alert: Updated savings ${formatUsd(params.newAnnualSavings)}/yr`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#09090b;background:#ffffff;">
      <p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6366f1;font-weight:700;margin:0 0 8px;">TokenMeter Price-Drop Alert</p>
      <h1 style="font-size:22px;margin:0 0 12px;">Provider pricing changed for your audited stack</h1>
      <p style="font-size:14px;color:#3f3f46;line-height:1.6;">
        When you last saved your audit, potential savings were <strong>${formatUsd(params.previousMonthlySavings)}/mo</strong>.
        Under updated provider rates, your potential savings are now <strong>${formatUsd(params.newMonthlySavings)}/mo</strong>
        (<strong>${formatUsd(params.newAnnualSavings)}/yr</strong>).
      </p>
      <p style="margin:24px 0;">
        <a href="${params.reportUrl}" style="display:inline-block;background:#09090b;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">
          View Saved Report
        </a>
      </p>
    </div>
  `;

  try {
    const response = await resend.emails.send({
      from,
      to: params.to,
      subject,
      html,
      text: `Provider pricing changed for your TokenMeter stack. Updated potential savings: ${formatUsd(params.newMonthlySavings)}/mo (${formatUsd(params.newAnnualSavings)}/yr). View report: ${params.reportUrl}`,
    });
    if (response.error) {
      return { sent: false, skippedReason: response.error.message };
    }
    return { sent: true, messageId: response.data?.id };
  } catch (err) {
    return {
      sent: false,
      skippedReason: err instanceof Error ? err.message : "Failed to send alert email",
    };
  }
}
