import { useEffect, useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { report_service } from "../service/report_service";
import {
  biggestPrizeGroup,
  ticketNumberOf,
  ticketPayoutOf,
  ticketStatusOf,
} from "../utils/report";

/** How many recent draws the "all draws" views look back over. */
export const RECENT_DRAWS_LIMIT = 20;

const idOf = (entity: any) => String(entity?.id ?? entity?._id ?? "");

/* ---------------- Draws (reference list) ---------------- */

export const useReportDraws = () =>
  useQuery<any[], Error>({
    queryKey: ["report-draws"],
    queryFn: () => report_service.getAllDraws(),
  });

/** Selected draw id from ?drawId=…; defaults to the latest draw once loaded. */
export const useSelectedDrawId = (draws: any[] | undefined) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const drawId = searchParams.get("drawId") || "";

  useEffect(() => {
    if (!drawId && draws && draws.length > 0) {
      const latest = idOf(draws[0]);
      if (latest) setSearchParams({ drawId: latest }, { replace: true });
    }
  }, [drawId, draws, setSearchParams]);

  const selectedDraw = useMemo(
    () => draws?.find((d) => idOf(d) === drawId),
    [draws, drawId]
  );

  return { drawId, selectedDraw };
};

/* ---------------- Sellers report (per-agent aggregation) ---------------- */

export const useReportAgents = () =>
  useQuery<any[], Error>({
    queryKey: ["report-agents"],
    queryFn: () => report_service.getAllAgents(),
  });

export interface SellerRow {
  agentId: string;
  name: string;
  phone: string;
  total: number;
  won: number;
  lost: number;
  pending: number;
  payout: number;
  winRate: number;
  /** This seller's winning tickets in the draw, sorted payout large → small. */
  winningTickets: any[];
}

export interface SellersReport {
  rows: SellerRow[];
  totals: { total: number; won: number; lost: number; pending: number; payout: number; winRate: number };
}

const emptyTotals = { total: 0, won: 0, lost: 0, pending: 0, payout: 0, winRate: 0 };

export const useSellersReport = (drawId: string) => {
  const { data: agents } = useReportAgents();

  const ticketQueries = useQueries({
    queries: (agents ?? []).map((agent: any) => ({
      queryKey: ["report-seller-tickets", idOf(agent), drawId],
      queryFn: () =>
        report_service.getTicketsByAgentAndDraw(idOf(agent), drawId),
      enabled: !!drawId && !!idOf(agent),
    })),
  });

  const isLoading =
    !agents || ticketQueries.some((q) => q.isLoading || q.isFetching);

  // Recompute only when an underlying query actually refetches.
  const queriesKey = ticketQueries.map((q) => q.dataUpdatedAt).join(",");

  const report: SellersReport = useMemo(() => {
    if (!agents) return { rows: [], totals: emptyTotals };

    const rows: SellerRow[] = agents.map((agent: any, i: number) => {
      const tickets: any[] = ticketQueries[i]?.data ?? [];
      const row: SellerRow = {
        agentId: idOf(agent),
        name: agent?.name || "-",
        phone: agent?.phone || "-",
        total: tickets.length,
        won: 0,
        lost: 0,
        pending: 0,
        payout: 0,
        winRate: 0,
        winningTickets: [],
      };
      tickets.forEach((t) => {
        const status = ticketStatusOf(t);
        row[status] += 1;
        row.payout += ticketPayoutOf(t);
        if (status === "won") row.winningTickets.push(t);
      });
      row.winRate = row.total ? (row.won / row.total) * 100 : 0;
      // Winning numbers: largest payout first, then largest number first.
      row.winningTickets.sort(
        (a, b) =>
          ticketPayoutOf(b) - ticketPayoutOf(a) ||
          String(ticketNumberOf(b)).localeCompare(String(ticketNumberOf(a)))
      );
      return row;
    });

    const totals = rows.reduce(
      (acc, r) => ({
        total: acc.total + r.total,
        won: acc.won + r.won,
        lost: acc.lost + r.lost,
        pending: acc.pending + r.pending,
        payout: acc.payout + r.payout,
        winRate: 0,
      }),
      { ...emptyTotals }
    );
    totals.winRate = totals.total ? (totals.won / totals.total) * 100 : 0;

    return { rows, totals };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agents, queriesKey]);

  return { ...report, isLoading };
};

/* ---------------- Winning numbers for one draw ---------------- */

export const useWinningNumbersReport = (drawId: string) => {
  const resultsQuery = useQuery<any[], Error>({
    queryKey: ["report-result-groups", drawId],
    queryFn: () => report_service.getResultGroups(drawId),
    enabled: !!drawId,
  });

  const winnersQuery = useQuery<any[], Error>({
    queryKey: ["report-winner-tickets", drawId],
    queryFn: () => report_service.getWinnerTickets(drawId),
    enabled: !!drawId,
  });

  const winnerTickets = useMemo(
    () => winnersQuery.data ?? [],
    [winnersQuery.data]
  );
  const payout = useMemo(
    () => winnerTickets.reduce((sum, t) => sum + ticketPayoutOf(t), 0),
    [winnerTickets]
  );

  return {
    groups: resultsQuery.data ?? [],
    winnerTickets,
    payout,
    isLoading: resultsQuery.isLoading || winnersQuery.isLoading,
    isError: resultsQuery.isError || winnersQuery.isError,
  };
};

/* ---------------- Biggest prize of each recent draw (history) ---------------- */

export interface BiggestPrizeHistoryRow {
  drawId: string;
  date: any;
  drawNumber?: string;
  prizeName: string;
  amount: number;
  type: string;
  numbers: string[];
}

export const useBiggestPrizeHistory = (draws: any[] | undefined) => {
  const recent = useMemo(
    () => (draws ?? []).slice(0, RECENT_DRAWS_LIMIT),
    [draws]
  );

  const queries = useQueries({
    queries: recent.map((draw) => ({
      queryKey: ["report-result-groups", idOf(draw)],
      queryFn: () => report_service.getResultGroups(idOf(draw)),
      enabled: !!idOf(draw),
    })),
  });

  const isLoading = queries.some((q) => q.isLoading);

  // Recompute only when the draw list or a fetched query actually changes.
  const recentIdsKey = recent.map(idOf).join(",");
  const queriesKey = queries.map((q) => q.dataUpdatedAt).join(",");

  const rows: BiggestPrizeHistoryRow[] = useMemo(
    () =>
      recent.flatMap((draw, i) => {
        const biggest = biggestPrizeGroup(queries[i]?.data ?? []);
        return biggest
          ? [
              {
                drawId: idOf(draw),
                date: draw?.date,
                drawNumber: draw?.drawNumber,
                prizeName: biggest.prizeName,
                amount: Number(biggest.amount || 0),
                type: biggest.type,
                numbers: biggest.numbers ?? [],
              },
            ]
          : [];
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recentIdsKey, queriesKey]
  );

  return { rows, isLoading };
};

/* ---------------- Winners across recent draws (flattened) ---------------- */

export interface WinnerRow {
  ticket: any;
  drawId: string;
  drawDate: any;
  drawNumber?: string;
  payout: number;
}

export const useAllDrawWinners = (draws: any[] | undefined) => {
  const recent = useMemo(
    () => (draws ?? []).slice(0, RECENT_DRAWS_LIMIT),
    [draws]
  );

  const queries = useQueries({
    queries: recent.map((draw) => ({
      queryKey: ["report-winner-tickets", idOf(draw)],
      queryFn: () => report_service.getWinnerTickets(idOf(draw)),
      enabled: !!idOf(draw),
    })),
  });

  const isLoading = queries.some((q) => q.isLoading);

  // Recompute only when the draw list or a fetched query actually changes.
  const recentIdsKey = recent.map(idOf).join(",");
  const queriesKey = queries.map((q) => q.dataUpdatedAt).join(",");

  const rows: WinnerRow[] = useMemo(
    () =>
      recent.flatMap((draw, i) =>
        (queries[i]?.data ?? []).map((ticket: any) => ({
          ticket,
          drawId: idOf(draw),
          drawDate: ticket?.DrawCategory?.date ?? draw?.date,
          drawNumber: ticket?.DrawCategory?.drawNumber ?? draw?.drawNumber,
          payout: ticketPayoutOf(ticket),
        }))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recentIdsKey, queriesKey]
  );

  return { rows, isLoading };
};
