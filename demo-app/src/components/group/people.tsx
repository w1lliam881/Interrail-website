"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, Eye, LogOut, PencilLine, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { formatDate } from "@/i18n/provider";
import { friends, userById } from "@/features/demo/content/users";
import { parseRef, type ItemRef } from "@/features/demo/types";
import { resolveItem } from "@/features/demo/items";
import { tripHasItem } from "@/features/demo/add-to-trip";
import { groupActions, ME_ID } from "@/features/trips/group";
import { tripActions, getTrip } from "@/features/trips/store";
import { groupRoles, type GroupRole, type Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Avatar, AvatarStack } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { addRefToTrip, fullName, PanelHeader, RoleBadge, suggestFromAttachment, attachmentView, useGroup } from "./shared";
import { notifyGroup, simulateAccepts } from "./sim";
import type { GroupCopy } from "./copy";

const roleIcon = { owner: Crown, editor: PencilLine, viewer: Eye } as const;

export function PeoplePanel({ trip }: { trip: Trip }) {
  const { c, locale, canManage } = useGroup(trip);
  const router = useRouter();
  const g = trip.group!;
  const [inviteOpen, setInviteOpen] = useState(false);
  const joined = g.members.filter((m) => m.status === "joined");
  const invited = g.members.filter((m) => m.status === "invited");
  const me = g.members.find((m) => m.userId === ME_ID);
  const order = [...g.members].sort((a, b) => Number(a.status === "invited") - Number(b.status === "invited") || groupRoles.indexOf(a.role) - groupRoles.indexOf(b.role));

  const remove = (userId: string) => {
    const name = fullName(userId);
    if (!window.confirm(c.removeConfirm(name))) return;
    groupActions.removeMember(trip.id, userId);
    groupActions.systemLine(trip.id, c.sys.removed(name.split(" ")[0]));
    toast(c.removedToast(name));
  };
  const setRole = (userId: string, role: GroupRole) => {
    groupActions.setRole(trip.id, userId, role);
    groupActions.systemLine(trip.id, c.sys.role(fullName(userId).split(" ")[0], c.roles[role]));
  };
  const leave = () => {
    if (!window.confirm(c.leaveConfirm)) return;
    const snapshot = getTrip(trip.id);
    tripActions.remove(trip.id);
    router.push("/trips");
    toast(c.leftToast, snapshot ? { actionLabel: c.undo, action: () => tripActions.restore(snapshot) } : {});
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section aria-labelledby="gp-people">
        <PanelHeader
          title={c.peopleTitle}
          lead={c.peopleLead(joined.length, invited.length)}
          action={canManage && (
            <button onClick={() => setInviteOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full bg-rail px-4 text-sm font-medium text-white hover:bg-rail-dark">
              <UserPlus className="size-4" aria-hidden /> {c.invite}
            </button>
          )}
        />
        <h3 id="gp-people" className="sr-only">{c.peopleTitle}</h3>
        <ul className="divide-y divide-line border-y border-line">
          {order.map((m) => {
            const u = userById[m.userId];
            const isMe = m.userId === ME_ID;
            const Icon = roleIcon[m.role];
            return (
              <li key={m.userId} className={cn("flex flex-wrap items-center gap-3 px-4 py-3.5 sm:flex-nowrap", m.status === "invited" && "bg-surface/40")}>
                <Avatar userId={m.userId} size={44} link={!isMe} className={m.status === "invited" ? "opacity-60" : ""} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {isMe ? (
                      <span className="font-medium text-night">{u?.name} <span className="text-muted">({c.you.toLowerCase()})</span></span>
                    ) : (
                      <Link href={`/community/u/${m.userId}`} className="font-medium text-night hover:underline">{u?.name ?? m.userId}</Link>
                    )}
                    <RoleBadge role={m.role} c={c} />
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                    <Icon className="size-3.5" aria-hidden />
                    {m.status === "invited" ? (
                      <span className="inline-flex items-center gap-1.5"><span className="size-1.5 animate-pulse rounded-full bg-sand" aria-hidden />{c.waiting}</span>
                    ) : (
                      <span>{m.joinedAt ? c.joinedOn(formatDate(m.joinedAt, locale, { day: "numeric", month: "short" })) : c.status.joined}{u ? ` · @${u.handle}` : ""}</span>
                    )}
                  </p>
                </div>
                {canManage && !isMe && m.role !== "owner" && (
                  <div className="flex w-full items-center gap-1.5 pl-14 sm:w-auto sm:pl-0">
                    <label className="sr-only" htmlFor={`role-${m.userId}`}>{c.changeRole}: {u?.name}</label>
                    <select
                      id={`role-${m.userId}`}
                      value={m.role}
                      onChange={(e) => (e.target.value === "owner" ? window.confirm(`${c.makeOwner}: ${u?.name}?`) && setRole(m.userId, "owner") : setRole(m.userId, e.target.value as GroupRole))}
                      className="h-9 rounded-full border border-line bg-surface px-3 text-sm text-night outline-none focus:border-night"
                    >
                      <option value="editor">{c.roles.editor}</option>
                      <option value="viewer">{c.roles.viewer}</option>
                      {m.status === "joined" && <option value="owner">{c.makeOwner}</option>}
                    </select>
                    <button onClick={() => remove(m.userId)} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-signal" aria-label={`${m.status === "invited" ? c.cancelInvite : c.remove}: ${u?.name}`} title={m.status === "invited" ? c.cancelInvite : c.remove}>
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {me && me.role !== "owner" ? (
            <button onClick={leave} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-night hover:border-signal hover:text-signal">
              <LogOut className="size-4" aria-hidden /> {c.leave}
            </button>
          ) : (
            <p className="text-xs text-muted">{c.ownerCantLeave}</p>
          )}
        </div>

        <SharedPlaces trip={trip} />
      </section>

      <aside className="space-y-4">
        <div className="rounded-md border border-line bg-paper p-5">
          <h3 className="flex items-center gap-2 font-serif text-lg text-night"><ShieldCheck className="size-4.5 text-forest" aria-hidden /> {c.rolesTitle}</h3>
          <dl className="mt-3 space-y-3 text-sm">
            {groupRoles.map((r) => (
              <div key={r}>
                <dt><RoleBadge role={r} c={c} /></dt>
                <dd className="mt-1 text-ink">{c.roleHelp[r]}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="px-1 text-xs text-muted"><span className="meta mr-1.5 rounded bg-surface px-1.5 py-0.5 text-ink">{c.demo}</span>{c.demoPeople}</p>
      </aside>

      <InviteDialog trip={trip} open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </div>
  );
}

export function InviteDialog({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  const { c, locale } = useGroup(trip);
  const available = friends.filter((f) => !trip.group?.members.some((m) => m.userId === f.id));
  const [picked, setPicked] = useState<Record<string, GroupRole>>({});
  const ids = Object.keys(picked);
  const send = () => {
    if (!ids.length) return;
    groupActions.invite(trip.id, ids.map((userId) => ({ userId, role: picked[userId] })));
    const names = ids.map((id) => fullName(id).split(" ")[0]).join(", ");
    groupActions.systemLine(trip.id, c.sys.invited(names));
    notifyGroup("invite", trip.id, "people", (x) => x.invitedToast(names), () => trip.name);
    simulateAccepts(trip.id, ids, locale);
    toast(c.invitedToast(names));
    setPicked({});
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title={c.inviteTitle} description={c.inviteHelp} closeLabel={c.close}>
      {available.length === 0 ? (
        <p className="text-sm text-muted">{c.noFriendsLeft}</p>
      ) : (
        <FriendPicker c={c} available={available.map((f) => f.id)} picked={picked} onChange={setPicked} />
      )}
      <button onClick={send} disabled={!ids.length} className="mt-5 w-full rounded-full bg-night py-3 text-sm font-medium text-deep hover:bg-sand disabled:opacity-40">
        {c.inviteSend(ids.length)}
      </button>
    </Dialog>
  );
}

/** Multi-select of friends with avatars, each with a role. */
export function FriendPicker({ c, available, picked, onChange }: { c: GroupCopy; available: string[]; picked: Record<string, GroupRole>; onChange: (p: Record<string, GroupRole>) => void }) {
  return (
    <ul className="space-y-1.5">
      {available.map((id) => {
        const u = userById[id];
        const on = id in picked;
        return (
          <li key={id} className={cn("flex items-center gap-3 rounded-md border px-3 py-2 transition-colors", on ? "border-night bg-mint/40" : "border-line")}>
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={on}
                onChange={() => {
                  const next = { ...picked };
                  if (on) delete next[id];
                  else next[id] = "editor";
                  onChange(next);
                }}
                className="size-4 accent-[var(--color-night)]"
              />
              <Avatar userId={id} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-night">{u?.name}</span>
                <span className="block truncate text-xs text-muted">@{u?.handle}</span>
              </span>
            </label>
            {on && (
              <select
                aria-label={`${c.changeRole}: ${u?.name}`}
                value={picked[id]}
                onChange={(e) => onChange({ ...picked, [id]: e.target.value as GroupRole })}
                className="h-8 rounded-full border border-line bg-paper px-2.5 text-xs text-night outline-none focus:border-night"
              >
                <option value="editor">{c.roles.editor}</option>
                <option value="viewer">{c.roles.viewer}</option>
              </select>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** What members recommend (public profile tips) plus places shared in the chat – deduplicated. */
function SharedPlaces({ trip }: { trip: Trip }) {
  const { c, locale, canEdit } = useGroup(trip);
  const g = trip.group!;
  const items = useMemo(() => {
    const map = new Map<string, { ref: ItemRef; by: Set<string>; chat: boolean }>();
    const add = (ref: ItemRef, by: string, chat: boolean) => {
      const key = `${ref.kind}:${ref.id}`;
      const cur = map.get(key) ?? { ref, by: new Set<string>(), chat: false };
      cur.by.add(by);
      cur.chat = cur.chat || chat;
      map.set(key, cur);
    };
    for (const m of g.messages) {
      const a = m.attachment;
      if (a && (a.kind === "destination" || a.kind === "gem" || a.kind === "post" || a.kind === "story")) add({ kind: a.kind, id: a.id }, m.authorId, true);
    }
    for (const m of g.members) {
      if (m.status !== "joined") continue;
      for (const r of userById[m.userId]?.recommends ?? []) {
        const ref = parseRef(r.replace(/^dest:/, "destination:"));
        add(ref, m.userId, false);
      }
    }
    return [...map.values()].filter((x) => resolveItem(x.ref, locale)).sort((a, b) => Number(b.chat) - Number(a.chat) || b.by.size - a.by.size);
  }, [g.messages, g.members, locale]);
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 6);

  return (
    <section className="mt-10" aria-labelledby="gp-shared">
      <h3 id="gp-shared" className="font-serif text-xl text-night">{c.sharedTitle}</h3>
      <p className="mt-1 text-sm text-muted">{c.sharedLead}</p>
      {items.length === 0 ? (
        <p className="mt-4 rounded-md border border-dashed border-line p-6 text-center text-sm text-muted">{c.sharedEmpty}</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {shown.map(({ ref, by, chat }) => {
            const v = resolveItem(ref, locale)!;
            const att = attachmentView({ kind: ref.kind, id: ref.id, title: v.title, url: "" }, trip, locale, c);
            const addRef: ItemRef | null = ref.kind === "gem" ? ref : v.destinationId ? { kind: "destination", id: v.destinationId } : null;
            const inTrip = addRef ? tripHasItem(trip, addRef) : false;
            return (
              <li key={v.key} className="flex flex-col overflow-hidden rounded-md border border-line bg-paper">
                <Link href={v.href} className="group flex gap-3 p-3">
                  <Photo id={v.photo} alt="" className="size-16 shrink-0 overflow-hidden rounded-md" sizes="64px" />
                  <span className="min-w-0 flex-1">
                    <span className="meta block text-muted">{c.kinds[ref.kind]}</span>
                    <span className="block truncate font-medium text-night group-hover:underline">{v.title}</span>
                    <span className="block truncate text-xs text-muted">{v.subtitle}</span>
                    <span className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                      {chat ? c.sharedInChat : c.recommendedBy}
                      <AvatarStack ids={[...by]} size={20} max={3} />
                    </span>
                  </span>
                </Link>
                <div className="mt-auto flex border-t border-line text-xs">
                  <button onClick={() => suggestFromAttachment(trip, att, locale, c)} className="flex-1 px-2 py-2.5 text-night hover:bg-surface">{c.suggestAsIdea}</button>
                  {addRef && canEdit && (
                    <button disabled={inTrip} onClick={() => addRefToTrip(trip, addRef, v.title, locale, c)} className="flex-1 border-l border-line px-2 py-2.5 font-medium text-signal hover:bg-surface disabled:font-normal disabled:text-muted">
                      {inTrip ? c.alreadyInTrip : `+ ${c.addToTrip}`}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {items.length > 6 && (
        <button onClick={() => setAll(!all)} className="mt-3 text-sm text-signal underline-offset-4 hover:underline">{all ? c.showLess : c.showAll(items.length)}</button>
      )}
    </section>
  );
}

