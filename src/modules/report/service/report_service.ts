import api from "../../../app/api/axios";
import { customer_service as drawService } from "../../category/service/service";
import { customer_service as agentService } from "../../agent/service/customer_service";
import { tickets_service } from "../../tickets/service/ticket_service";
import { result_service } from "../../dashboard/service/service";

/**
 * Reporting reads existing endpoints only (no new backend work):
 *  - GET  /draw-category                    -> all draws
 *  - GET  /winner-ticket/:drawId            -> winning tickets (all sellers)
 *  - GET  /result/:drawId (dashboard svc)   -> winning numbers per prize group
 */

const asArray = (...candidates: any[]): any[] => {
  for (const c of candidates) {
    if (Array.isArray(c)) return c;
  }
  return [];
};

export const getAllDraws = async (): Promise<any[]> => {
  const res: any = await drawService.getPaginatedData({ limit: 1000, page: 1 });
  return asArray(res?.drawCategories, res?.data?.drawCategories, res?.data);
};

export const getAllAgents = async (): Promise<any[]> => {
  const res: any = await agentService.getPaginatedData({ limit: 1000, page: 1 });
  return asArray(res?.agents, res?.data?.agents, res?.data);
};

export const getTicketsByAgentAndDraw = async (
  agentId: string,
  drawId: string
): Promise<any[]> => {
  const res: any = await tickets_service.getByAgentId(agentId, drawId);
  return asArray(res?.tickets, res?.data?.tickets, res?.data);
};

export const getWinnerTickets = async (drawId: string): Promise<any[]> => {
  const res: any = await api.get(`/winner-ticket/${drawId}`);
  const payload = res?.data;
  return asArray(
    payload?.winnerTickets,
    payload?.data?.winnerTickets,
    payload?.tickets,
    payload?.data?.tickets,
    payload?.data
  );
};

/** Winning-number groups for a draw, normalized from the /result payload. */
export const getResultGroups = async (drawId: string): Promise<any[]> => {
  const res: any = await result_service.getCategoryById(drawId);
  const groups = asArray(res?.results, res?.data?.results, res?.data);
  return groups
    .map((g: any) => {
      const numbersKey =
        (Array.isArray(g?.numbers) && g.numbers.length ? "numbers" : undefined) ||
        Object.keys(g ?? {}).find(
          (k) => Array.isArray(g[k]) && g[k].length > 0
        );
      const numbers: string[] = numbersKey
        ? g[numbersKey].map((n: any) =>
            String(
              typeof n === "object"
                ? n?.number ?? n?.ticketNumber ?? n?.value ?? ""
                : n
            )
          )
        : [];
      return {
        ...g,
        prizeName: g?.nameMM || g?.name || g?.title || g?.prizeName || "Prize",
        amount: g?.amount ?? g?.rewardAmount ?? g?.reward ?? 0,
        type: g?.type ?? "prize",
        numbers,
      };
    })
    .filter((g: any) => g.numbers.length > 0);
};

export const report_service = {
  getAllDraws,
  getAllAgents,
  getTicketsByAgentAndDraw,
  getWinnerTickets,
  getResultGroups,
};
