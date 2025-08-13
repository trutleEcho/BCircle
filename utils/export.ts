import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { Platform } from 'react-native';
import { BCEvent, Member } from '../types';
import { BRAND_DARK_GREEN, BRAND_LIGHT_GREEN } from './theme';

const sanitize = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
};

const csvLines = (rows: Array<Array<unknown>>): string => rows.map(r => r.map(sanitize).join(',')).join('\n');

const formatCurrency = (amount: number): string => `₹${Number(amount || 0).toLocaleString()}`;

export const buildBCEventCSV = (event: BCEvent, members: Member[]): string => {
  const memberName = (id: string) => members.find(m => m.id === id)?.name || 'Unknown';
  const overview: Array<Array<unknown>> = [
    ['BC Event Overview'],
    [],
    ['Title', event.title],
    ['Start Date', new Date(event.startDate).toLocaleDateString()],
    ['Status', event.status],
    ['Monthly Contribution', formatCurrency(event.monthlyContribution)],
    ['Total Members', event.totalMembers],
  ];

  const winnersHeader = [['Winners'], ['Month', 'Winner', 'Amount']];
  const winnersRows = event.winners
    .slice().sort((a, b) => a.month - b.month)
    .map(w => [w.month, memberName(w.winnerMemberId), formatCurrency(w.amount)]);

  const paymentsHeader = [['Payments'], ['Month', 'Member', 'Amount', 'Paid On']];
  const paymentsRows = event.payments
    .slice().sort((a, b) => a.month - b.month)
    .map(p => [p.month, memberName(p.memberId), formatCurrency(p.amountPaid), new Date(p.paidOn).toLocaleDateString()]);

  const rows: Array<Array<unknown>> = [
    ...overview,
    [],
    ...winnersHeader,
    ...winnersRows,
    [],
    ...paymentsHeader,
    ...paymentsRows,
  ];
  return csvLines(rows);
};

export const exportBCEventToCSV = async (event: BCEvent, members: Member[]): Promise<string | null> => {
  try {
    const csv = buildBCEventCSV(event, members);
    const fileName = `bc-event-${event.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}.csv`;
    const uri = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}${fileName}` : `${fileName}`;
    await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Share CSV', UTI: 'public.comma-separated-values-text' });
    }
    return uri;
  } catch (e) {
    console.error('Error exporting CSV', e);
    return null;
  }
};

export const buildBCEventHTML = (event: BCEvent, members: Member[]): string => {
  const memberName = (id: string) => members.find(m => m.id === id)?.name || 'Unknown';
  const winnersRows = event.winners
    .slice().sort((a, b) => a.month - b.month)
    .map(w => `<tr><td>${w.month}</td><td>${memberName(w.winnerMemberId)}</td><td>${formatCurrency(w.amount)}</td></tr>`)
    .join('');
  const paymentsRows = event.payments
    .slice().sort((a, b) => a.month - b.month)
    .map(p => `<tr><td>${p.month}</td><td>${memberName(p.memberId)}</td><td>${formatCurrency(p.amountPaid)}</td><td>${new Date(p.paidOn).toLocaleDateString()}</td></tr>`)
    .join('');

  return `
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', 'Apple Color Emoji', 'Segoe UI Emoji'; margin: 24px; color: #111; }
    h1 { color: ${BRAND_DARK_GREEN}; margin-bottom: 4px; }
    h2 { color: ${BRAND_DARK_GREEN}; margin-top: 24px; }
    .muted { color: #6B7280; }
    .card { border: 1px solid #E5E7EB; border-radius: 12px; padding: 16px; background: #fff; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #E5E7EB; padding: 8px; text-align: left; font-size: 12px; }
    th { background: ${BRAND_LIGHT_GREEN}; color: #fff; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; }
    .chip { background: #F7FAF7; border: 1px solid #E5E7EB; padding: 8px 10px; border-radius: 8px; }
  </style>
  <title>BC Event ${event.title}</title>
  </head>
<body>
  <h1>BC Event: ${event.title}</h1>
  <div class="grid">
    <div class="chip"><strong>Start Date:</strong> ${new Date(event.startDate).toLocaleDateString()}</div>
    <div class="chip"><strong>Status:</strong> ${event.status}</div>
    <div class="chip"><strong>Monthly Contribution:</strong> ${formatCurrency(event.monthlyContribution)}</div>
    <div class="chip"><strong>Total Members:</strong> ${event.totalMembers}</div>
  </div>
  <h2>Winners</h2>
  <div class="card">
    <table>
      <thead><tr><th>Month</th><th>Winner</th><th>Amount</th></tr></thead>
      <tbody>${winnersRows || '<tr><td colspan="3" class="muted">No winners recorded.</td></tr>'}</tbody>
    </table>
  </div>
  <h2>Payments</h2>
  <div class="card">
    <table>
      <thead><tr><th>Month</th><th>Member</th><th>Amount</th><th>Paid On</th></tr></thead>
      <tbody>${paymentsRows || '<tr><td colspan="4" class="muted">No payments recorded.</td></tr>'}</tbody>
    </table>
  </div>
</body>
</html>`;
};

export const exportBCEventToPDF = async (event: BCEvent, members: Member[]): Promise<string | null> => {
  try {
    const html = buildBCEventHTML(event, members);
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share PDF' });
    }
    return uri;
  } catch (e) {
    console.error('Error exporting PDF', e);
    return null;
  }
};


