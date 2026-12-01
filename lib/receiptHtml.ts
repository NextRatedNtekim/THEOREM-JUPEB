/**
 * Builds the printable HTML for a payment receipt. Pure (no native modules),
 * so it can be unit-tested. lib/receipts.ts turns this into a PDF.
 *
 * A receipt is only made from a real payment the server recorded (Paystack
 * reference, amount, date), never from guessed data.
 */
export type ReceiptPayment = { reference: string; amountKobo: number; createdAt: string };

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function formatNaira(kobo: number): string {
  const naira = kobo / 100;
  return `\u20A6${naira.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function receiptPage(p: ReceiptPayment, email: string | null, isLast: boolean): string {
  return `
  <section class="page" style="${isLast ? '' : 'page-break-after: always;'}">
    <div class="brand">
      <div class="logo">T</div>
      <div>
        <div class="brand-name">THEOREM</div>
        <div class="brand-sub">JUPEB exam prep</div>
      </div>
      <div class="badge">PAID</div>
    </div>

    <h1>Payment receipt</h1>

    <table class="meta">
      <tr><td class="k">Receipt number</td><td class="v mono">${esc(p.reference)}</td></tr>
      <tr><td class="k">Date paid</td><td class="v">${esc(formatDateTime(p.createdAt))}</td></tr>
      <tr><td class="k">Billed to</td><td class="v">${esc(email ?? 'THEOREM student')}</td></tr>
      <tr><td class="k">Payment method</td><td class="v">Paystack</td></tr>
    </table>

    <table class="items">
      <thead><tr><th>Description</th><th class="r">Amount</th></tr></thead>
      <tbody>
        <tr><td>THEOREM Premium &mdash; 9-month plan</td><td class="r">${esc(formatNaira(p.amountKobo))}</td></tr>
      </tbody>
      <tfoot><tr><td>Total paid</td><td class="r">${esc(formatNaira(p.amountKobo))}</td></tr></tfoot>
    </table>

    <p class="note">This receipt confirms that the payment above was received by THEOREM through Paystack.
    Keep it for your records. If anything looks wrong, contact payment support in the app and quote the receipt number.</p>
  </section>`;
}

export function buildReceiptsHtml(payments: ReceiptPayment[], email: string | null): string {
  const pages = payments.map((p, i) => receiptPage(p, email, i === payments.length - 1)).join('\n');
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8" />
<style>
  @page { margin: 28px; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif; color: #12140F; margin: 0; }
  .page { padding: 12px 8px; }
  .brand { display: flex; align-items: center; gap: 12px; padding-bottom: 18px; border-bottom: 3px solid #9FCB2E; }
  .logo { width: 40px; height: 40px; border-radius: 12px; background: #9FCB2E; color: #173404; font-weight: 800; font-size: 22px; text-align: center; line-height: 40px; }
  .brand-name { font-weight: 800; font-size: 18px; letter-spacing: 1px; }
  .brand-sub { font-size: 11px; color: #5b6050; margin-top: 2px; }
  .badge { margin-left: auto; background: #9FCB2E; color: #173404; font-weight: 800; font-size: 11px; padding: 6px 12px; border-radius: 10px; letter-spacing: 1px; }
  h1 { font-size: 22px; margin: 26px 0 16px; }
  table { width: 100%; border-collapse: collapse; }
  .meta td { padding: 9px 0; border-bottom: 1px solid #e6e8df; font-size: 13px; }
  .meta .k { color: #5b6050; width: 38%; }
  .meta .v { font-weight: 700; text-align: right; }
  .mono { font-family: 'Courier New', monospace; word-break: break-all; }
  .items { margin-top: 28px; font-size: 13px; }
  .items th { text-align: left; font-size: 11px; color: #5b6050; letter-spacing: 0.6px; text-transform: uppercase; padding: 8px 0; border-bottom: 2px solid #12140F; }
  .items td { padding: 12px 0; border-bottom: 1px solid #e6e8df; }
  .items tfoot td { font-weight: 800; font-size: 15px; border-bottom: none; padding-top: 14px; }
  .r, .items th.r { text-align: right; }
  .note { margin-top: 30px; font-size: 11.5px; line-height: 1.6; color: #5b6050; }
</style></head>
<body>${pages}</body></html>`;
}
