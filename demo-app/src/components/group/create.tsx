"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, UsersRound, X } from "lucide-react";
import { destinationById } from "@/features/destinations/data";
import { friends } from "@/features/demo/content/users";
import { tripActions, uid } from "@/features/trips/store";
import { ME_ID } from "@/features/trips/group";
import type { Group, GroupRole, Message } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { groupCopy } from "./copy";
import { FriendPicker } from "./people";
import { DestinationSearch, fullName, inputCls, labelCls } from "./shared";
import { notifyGroup, simulateAccepts } from "./sim";

const ORIGINS = ["stockholm", "gothenburg", "malmo", "oslo", "copenhagen", "hamburg", "berlin", "amsterdam", "paris", "lyon", "munich", "zurich", "vienna"];

function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Button (+ dialog) that creates a new group trip and invites fictional friends. Used on My Trips → Group trips. */
export function CreateGroupTripButton({ className }: { className?: string }) {
  const c = useCopy(groupCopy);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={className ?? "inline-flex h-10 items-center gap-2 rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark"}
      >
        <UsersRound className="size-4" aria-hidden /> {c.createButton}
      </button>
      <CreateGroupTripDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function CreateGroupTripDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useCopy(groupCopy);
  const { locale } = useI18n();
  const router = useRouter();
  const [name, setName] = useState("");
  const [start, setStart] = useState(() => inDays(60));
  const [origin, setOrigin] = useState("stockholm");
  const [picked, setPicked] = useState<Record<string, GroupRole>>({});
  const [stops, setStops] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  const origins = useMemo(() => ORIGINS.filter((id) => destinationById[id]).sort((a, b) => destinationById[a].name[locale].localeCompare(destinationById[b].name[locale], locale)), [locale]);
  const ids = Object.keys(picked);
  const valid = name.trim().length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(start);

  const create = () => {
    setTouched(true);
    if (!valid) return;
    const now = new Date().toISOString();
    const me = fullName(ME_ID).split(" ")[0];
    const names = ids.map((id) => fullName(id).split(" ")[0]).join(", ");
    const sys = (text: string, offset: number): Message => ({ id: uid(), authorId: ME_ID, text, createdAt: new Date(Date.now() + offset).toISOString(), attachment: null, system: true });
    const perPerson = locale === "sv" ? 12000 : 1100;
    const group: Group = {
      ownerId: ME_ID,
      members: [{ userId: ME_ID, role: "owner", status: "joined", joinedAt: now }, ...ids.map((userId) => ({ userId, role: picked[userId], status: "invited" as const, joinedAt: "" }))],
      suggestions: [],
      expenses: [],
      messages: [sys(c.sys.created(me), 0), ...(ids.length ? [sys(c.sys.invited(names), 1)] : [])],
      budgetPerPerson: perPerson,
      contributions: {},
      settled: [],
      lastReadAt: new Date(Date.now() + 5).toISOString(),
    };
    const t = tripActions.create({
      name: name.trim().slice(0, 80),
      startDate: start,
      originId: origin,
      budget: perPerson * (ids.length + 1),
      currency: locale === "sv" ? "SEK" : "EUR",
      preferences: [],
      travellers: Math.min(20, ids.length + 1),
      stops: stops.map((d) => ({ id: uid(), destinationId: d, nights: 2, note: "" })),
      cover: stops[0] ?? "",
      group,
    });
    if (ids.length) {
      notifyGroup("invite", t.id, "people", (x) => x.invitedToast(names), () => t.name);
      simulateAccepts(t.id, ids, locale);
    }
    toast(c.createdToast);
    setName(""); setPicked({}); setStops([]); setTouched(false);
    onClose();
    router.push(`/trips/${t.id}?tab=people`);
  };

  return (
    <Dialog open={open} onClose={onClose} title={c.createTitle} description={c.createLead} size="lg" closeLabel={c.close}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <label className="block">
          <span className={labelCls}>{c.name}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={c.namePh} className={inputCls} aria-invalid={touched && !name.trim()} autoFocus />
          {touched && !name.trim() && <span className="mt-1 block text-xs text-signal">{c.nameRequired}</span>}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelCls}>{c.startDate}</span>
            <input type="date" value={start} min={inDays(0)} onChange={(e) => setStart(e.target.value)} className={inputCls} />
          </label>
          <label className="block">
            <span className={labelCls}>{c.origin}</span>
            <select value={origin} onChange={(e) => setOrigin(e.target.value)} className={inputCls}>
              {origins.map((id) => <option key={id} value={id}>{destinationById[id].name[locale]}</option>)}
            </select>
          </label>
        </div>
        <fieldset>
          <legend className={labelCls}>{c.inviteFriends}</legend>
          <FriendPicker c={c} available={friends.map((f) => f.id)} picked={picked} onChange={setPicked} />
        </fieldset>
        <div>
          <p className={labelCls}>{c.firstStops}</p>
          {stops.length > 0 && (
            <ol className="mb-2 flex flex-wrap gap-1.5">
              {stops.map((d, i) => (
                <li key={d} className="inline-flex items-center gap-1.5 border border-line py-1 pl-2.5 pr-1 text-sm text-night">
                  <span className="font-mono text-[11px] text-muted">{i + 1}</span> {destinationById[d]?.name[locale]}
                  <button type="button" onClick={() => setStops(stops.filter((x) => x !== d))} className="grid size-6 place-items-center rounded-full text-muted hover:bg-surface hover:text-night" aria-label={`${c.cancel}: ${destinationById[d]?.name[locale]}`}>
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ol>
          )}
          <DestinationSearch
            placeholder={c.searchDest}
            limit={5}
            selected={stops}
            exclude={[origin]}
            onPick={(id) => setStops(stops.includes(id) ? stops.filter((x) => x !== id) : [...stops, id].slice(0, 10))}
          />
        </div>
        <p className="text-xs text-muted"><span className="meta mr-1.5 border border-line px-1 py-0.5">{c.demo}</span>{c.demoPeople}</p>
        <button type="submit" className={cn("inline-flex w-full items-center justify-center gap-2 rounded-full bg-rail py-3 text-sm font-medium text-white hover:bg-rail-dark", !valid && "opacity-60")}>
          <Plus className="size-4" aria-hidden /> {c.create}
        </button>
      </form>
    </Dialog>
  );
}
