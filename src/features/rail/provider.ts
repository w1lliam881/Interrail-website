/**
 * RailProvider – replaceable source of train connections.
 * Today: the curated network (typical times, estimates). Later: an approved provider or open GTFS data
 * returning real departures – only after explicit approval of any costs.
 */
import { getLeg, type Leg } from "./engine";

export type Connection = Leg & { source: string; departures?: { departs: string; arrives: string; operator?: string }[] };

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
    return { ...getLeg(fromId, toId), source: "curated" };
  },
};
