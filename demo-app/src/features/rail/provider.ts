/**
 * RailProvider – replaceable source of train connections.
 * Today: the curated network (indicative typical times) with a flagged geographic fallback.
 * Later: an approved provider or processed open timetable data (GTFS) returning verified legs and
 * departures through the same shape – only after explicit approval of any costs or accounts.
 */
import { getLeg, type Leg } from "@/features/route/rail-provider";

export type Connection = Leg & { departures?: { departs: string; arrives: string; operator?: string }[] };

export interface RailProvider {
  id: string;
  /** Live/scheduled data (true) or typical estimates (false). */
  live: boolean;
  getConnection(fromId: string, toId: string, date?: string): Promise<Connection>;
}

export const curatedProvider: RailProvider = {
  id: "curated",
  live: false,
  async getConnection(fromId, toId) {
    return getLeg(fromId, toId);
  },
};
