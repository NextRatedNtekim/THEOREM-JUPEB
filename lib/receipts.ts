/**
 * Creates a PDF receipt on the phone and opens the share sheet so the student
 * can save it to Files / Drive or send it on WhatsApp or email.
 * No server PDF is needed: the CMS already records each Paystack payment
 * (reference, amount, date); the PDF is made from that.
 */
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildReceiptsHtml, type ReceiptPayment } from './receiptHtml';

const safeName = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'receipt';

/** One payment → one receipt. Several payments → one PDF with a page per receipt. */
export async function shareReceipts(payments: ReceiptPayment[], email: string | null): Promise<void> {
  if (payments.length === 0) throw new Error('There is no payment to make a receipt for.');
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Saving or sharing files is not available on this device.');
  }

  const { uri } = await Print.printToFileAsync({ html: buildReceiptsHtml(payments, email) });

  // Give the file a readable name instead of the random one the printer picks.
  const base = payments.length === 1 ? `THEOREM-receipt-${safeName(payments[0].reference)}` : 'THEOREM-receipts';
  let shareUri = uri;
  try {
    const named = `${FileSystem.cacheDirectory ?? ''}${base}.pdf`;
    await FileSystem.deleteAsync(named, { idempotent: true });
    await FileSystem.copyAsync({ from: uri, to: named });
    shareUri = named;
  } catch {
    // keep the original file if renaming fails
  }

  await Sharing.shareAsync(shareUri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: payments.length === 1 ? 'THEOREM payment receipt' : 'THEOREM payment receipts',
  });
}
