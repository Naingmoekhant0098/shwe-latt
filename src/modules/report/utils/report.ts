import * as XLSX from "xlsx";

/* ---------- Ticket field helpers (defensive: API field names vary) ---------- */

export type TicketStatus = "won" | "lost" | "pending";

export const ticketStatusOf = (ticket: any): TicketStatus => {
  const s = String(ticket?.status ?? "").toLowerCase();
  if (["won", "win", "winning"].includes(s)) return "won";
  if (["lost", "lose"].includes(s)) return "lost";
  return "pending";
};

const NUMBER_KEYS = ["number", "ticketNumber", "ticket_number", "ticketNo", "no"];

export const ticketNumberOf = (ticket: any): string =>
  String(
    NUMBER_KEYS.map((k) => ticket?.[k] ?? ticket?.ticket?.[k]).find(
      (v) => v !== undefined && v !== null && v !== ""
    ) ?? "-"
  );

export const ticketPayoutOf = (ticket: any): number => {
  const direct = Number(
    ticket?.totalReward ?? ticket?.rewardAmount ?? ticket?.prizeAmount ?? 0
  );
  if (direct > 0) return direct;
  const prizes: any[] = Array.isArray(ticket?.prizes) ? ticket.prizes : [];
  return prizes.reduce((sum, p) => sum + Number(p?.rewardAmount ?? 0), 0);
};

export const ticketPrizesLabel = (ticket: any): string => {
  const prizes: any[] = Array.isArray(ticket?.prizes) ? ticket.prizes : [];
  if (prizes.length) {
    return prizes
      .map(
        (p) =>
          `${p.prizeNameMM || p.prizeName || "Prize"} (${Number(
            p.rewardAmount || 0
          ).toLocaleString()} TBH)`
      )
      .join(", ");
  }
  if (ticket?.prizeWon || ticket?.prizeName) {
    return String(ticket.prizeWon || ticket.prizeName);
  }
  return "-";
};

/** The group with the highest prize amount (the "biggest" prize), if any. */
export const biggestPrizeGroup = (groups: any[]): any | undefined =>
  [...(groups ?? [])].sort(
    (a, b) => Number(b?.amount || 0) - Number(a?.amount || 0)
  )[0];

export const sellerNameOf = (ticket: any): string =>
  ticket?.Agent?.name ||
  ticket?.agent?.name ||
  ticket?.Customer?.name ||
  ticket?.customer?.name ||
  "-";

/* ---------- Formatting ---------- */

export const formatMoney = (value: number) =>
  `${Number(value || 0).toLocaleString()} TBH`;

export const formatDrawDate = (date: any): string =>
  date
    ? new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "-";

/* ---------- Number search (Myanmar digits to Latin) ---------- */

const toLatinDigits = (s: string) =>
  s.replace(/[၀-၉]/g, (d) => String("၀၁၂၃၄၅၆၇၈၉".indexOf(d)));

export const normalizeNumberQuery = (v: unknown) =>
  toLatinDigits(String(v ?? "")).replace(/\s+/g, "");

export const ticketMatchesNumber = (ticket: any, rawQuery: string) => {
  const q = normalizeNumberQuery(rawQuery);
  if (!q) return true;
  return normalizeNumberQuery(ticketNumberOf(ticket)).includes(q);
};

/* ---------- Excel export (same pattern as agent detail page) ---------- */

export interface ExcelSheet {
  name: string;
  headers: string[];
  rows: (string | number)[][];
  widths?: number[];
}

export const exportReportToExcel = (filename: string, sheets: ExcelSheet[]) => {
  const workbook = XLSX.utils.book_new();
  sheets.forEach((sheet) => {
    const worksheet = XLSX.utils.aoa_to_sheet([sheet.headers, ...sheet.rows]);
    if (sheet.widths) worksheet["!cols"] = sheet.widths.map((w) => ({ wch: w }));
    XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name.slice(0, 31));
  });
  XLSX.writeFile(workbook, filename);
};
