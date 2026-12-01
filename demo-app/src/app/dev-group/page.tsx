"use client";
// TEMPORARY test route for the group panels – delete before finishing.
import { useState } from "react";
import { useTrip, useTrips } from "@/features/trips/store";
import { GroupPanel, groupTabIds, CreateGroupTripButton, GroupSummary, GroupTripCard, type GroupTabId } from "@/components/group";

export default function Page() {
  const [tab, setTab] = useState<GroupTabId>("people");
  const [id, setId] = useState("trip-riviera-friends");
  const trips = useTrips();
  const trip = useTrip(id);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 flex flex-wrap gap-2">
        <CreateGroupTripButton />
        <select id="trip-select" value={id} onChange={(e) => setId(e.target.value)} className="bg-surface text-night">
          {(trips ?? []).filter((t) => t.group).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      {trip && <div className="mb-4"><GroupSummary trip={trip} /></div>}
      {trip && <div className="mb-4 w-80"><GroupTripCard trip={trip} /></div>}
      <div className="mb-4 flex gap-2">
        {groupTabIds.map((t) => <button key={t} data-tab={t} onClick={() => setTab(t)} className={t === tab ? "text-signal underline" : "text-night"}>{t}</button>)}
      </div>
      {trip && <GroupPanel trip={trip} tab={tab} />}
    </div>
  );
}
