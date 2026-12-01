import { z } from "zod";

export const preferenceValues = ["city", "coast", "mountains", "culture", "food", "nightlife", "nature", "scenic", "budget", "slow"] as const;
export const currencyValues = ["SEK", "EUR", "NOK", "DKK", "GBP", "USD"] as const;

export const stopSchema = z.object({
  id: z.string(),
  destinationId: z.string(),
  nights: z.number().int().min(0).max(30),
  note: z.string().max(500).default(""),
});

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal(""));

/** Train details the user entered themselves (e.g. from their booking) – shown as confirmed by the user. */
export const trainDetailSchema = z.object({
  id: z.string(),
  fromId: z.string(),
  toId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  departs: time.default(""),
  arrives: time.default(""),
  operator: z.string().max(60).default(""),
  trainNumber: z.string().max(30).default(""),
  reservation: z.enum(["", "booked", "not_needed", "todo"]).default(""),
  bookingRef: z.string().max(60).default(""),
});

export const passSchema = z.object({
  type: z.string().max(40),
  validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
  notes: z.string().max(500).default(""),
});

export const expenseCategories = ["transport", "accommodation", "food", "activities", "other"] as const;
export const expenseSchema = z.object({
  id: z.string(),
  amount: z.number().min(0).max(1_000_000),
  currency: z.enum(currencyValues),
  category: z.enum(expenseCategories),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().max(200).default(""),
  /** true = planned/estimated cost, false = actually paid. */
  isEstimate: z.boolean().default(false),
});

export const bookingKinds = ["train", "accommodation", "activity", "pass", "other"] as const;
export const bookingSchema = z.object({
  id: z.string(),
  kind: z.enum(bookingKinds),
  title: z.string().trim().min(1).max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
  reference: z.string().max(100).default(""),
  notes: z.string().max(1000).default(""),
  /** Kept for compatibility with the main site (file uploads are not part of the demo). */
  filePath: z.string().max(400).default(""),
  fileName: z.string().max(200).default(""),
  /** Demo bookings made through Travel Hub – always fictional, always labelled "Demo". */
  demo: z.boolean().default(false),
  status: z.enum(["confirmed", "pending", "cancelled"]).default("confirmed"),
  price: z.number().min(0).max(1_000_000).default(0),
  currency: z.enum(currencyValues).default("EUR"),
  time: z.string().max(20).default(""),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
  destinationId: z.string().max(60).default(""),
  provider: z.string().max(120).default(""),
  guests: z.number().int().min(0).max(20).default(0),
  /** Catalogue id of the booked item (hub offer, gem, …). */
  refId: z.string().max(80).default(""),
  createdAt: z.string().default(""),
});

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** A route alternative the user chose to keep (never applied without the user's action). */
export const savedRouteSchema = z.object({
  id: z.string(),
  name: z.string().max(80),
  createdAt: z.string(),
  stops: z.array(z.object({ destinationId: z.string(), nights: z.number().int().min(0).max(30) })).max(40),
});

/** Accommodation the user saved for a destination (user-provided; prices/availability are never fetched). */
export const staySchema = z.object({
  id: z.string(),
  destinationId: z.string(),
  name: z.string().trim().min(1).max(200),
  kind: z.enum(["hostel", "hotel", "apartment", "budget", "other"]).default("hostel"),
  url: z.string().url().max(500).or(z.literal("")).default(""),
  checkIn: date.or(z.literal("")).default(""),
  checkOut: date.or(z.literal("")).default(""),
  bookingStatus: z.enum(["saved", "booked", "cancelled"]).default("saved"),
  notes: z.string().max(500).default(""),
});

/** A plan for a day: from the user, or a notable place picked from open data (Wikidata). */
export const activitySchema = z.object({
  id: z.string(),
  destinationId: z.string(),
  date: date.or(z.literal("")).default(""),
  title: z.string().trim().min(1).max(200),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")).default(""),
  notes: z.string().max(500).default(""),
  url: z.string().max(500).default(""),
  source: z.enum(["user", "wikidata", "gem", "group", "booking"]).default("user"),
  refId: z.string().max(40).default(""),
});

/** One entry in the trip journal (memories, notes, highlights). Photos are photo-library ids or small data URLs. */
export const journalSchema = z.object({
  id: z.string(),
  date: date.or(z.literal("")).default(""),
  destinationId: z.string().default(""),
  title: z.string().max(140).default(""),
  text: z.string().max(4000).default(""),
  photos: z.array(z.string().max(300_000)).max(6).default([]),
  highlight: z.boolean().default(false),
  mood: z.enum(["", "wow", "calm", "fun", "tired", "delicious"]).default(""),
  createdAt: z.string(),
});

/** Group trips: the trip document itself carries members, ideas, votes, shared expenses and the chat. */
export const groupRoles = ["owner", "editor", "viewer"] as const;
export const memberSchema = z.object({
  userId: z.string(),
  role: z.enum(groupRoles).default("editor"),
  status: z.enum(["joined", "invited"]).default("joined"),
  joinedAt: z.string().default(""),
});
export const attachmentSchema = z.object({
  kind: z.enum(["destination", "gem", "activity", "suggestion", "post", "story", "link", "booking"]),
  id: z.string().max(120),
  title: z.string().max(200).default(""),
  url: z.string().max(500).default(""),
});
export const suggestionSchema = z.object({
  id: z.string(),
  kind: z.enum(["destination", "activity", "gem"]),
  title: z.string().max(200),
  note: z.string().max(500).default(""),
  /** Catalogue id (destination or gem) when the idea is a known place. */
  refId: z.string().max(80).default(""),
  destinationId: z.string().max(80).default(""),
  byId: z.string(),
  createdAt: z.string(),
  /** userId → +1 / -1 */
  votes: z.record(z.string(), z.number().int().min(-1).max(1)).default({}),
  status: z.enum(["open", "approved", "rejected", "added"]).default("open"),
});
export const groupExpenseSchema = z.object({
  id: z.string(),
  title: z.string().max(160),
  amount: z.number().min(0).max(1_000_000),
  paidBy: z.string(),
  splitAmong: z.array(z.string()).min(1),
  category: z.enum(expenseCategories).default("other"),
  date: date.or(z.literal("")).default(""),
  createdAt: z.string(),
});
export const messageSchema = z.object({
  id: z.string(),
  authorId: z.string(),
  text: z.string().max(2000).default(""),
  createdAt: z.string(),
  attachment: attachmentSchema.nullable().default(null),
  /** System lines ("Maja joined", "Itinerary updated") render quieter. */
  system: z.boolean().default(false),
});
export const groupSchema = z.object({
  ownerId: z.string().default("me"),
  members: z.array(memberSchema).default([]),
  suggestions: z.array(suggestionSchema).default([]),
  expenses: z.array(groupExpenseSchema).default([]),
  messages: z.array(messageSchema).default([]),
  /** Per-person budget everyone agreed on (trip currency). */
  budgetPerPerson: z.number().min(0).max(1_000_000).default(0),
  /** Money each member has put in the shared kitty. */
  contributions: z.record(z.string(), z.number().min(0)).default({}),
  /** Settlements already paid back: "from→to" → amount. */
  settled: z.array(z.object({ from: z.string(), to: z.string(), amount: z.number(), at: z.string() })).default([]),
  /** Unread counter for the demo user. */
  lastReadAt: z.string().default(""),
});

export const tripSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1).max(80),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  originId: z.string(),
  budget: z.number().min(0).max(1_000_000),
  currency: z.enum(currencyValues),
  preferences: z.array(z.enum(preferenceValues)).default([]),
  stops: z.array(stopSchema).max(40),
  /** Sample trips are clearly labelled in the UI. */
  isSample: z.boolean().default(false),
  trainDetails: z.array(trainDetailSchema).default([]),
  pass: passSchema.nullable().default(null),
  expenses: z.array(expenseSchema).default([]),
  travellers: z.number().int().min(1).max(20).default(1),
  savedRoutes: z.array(savedRouteSchema).max(10).default([]),
  stays: z.array(staySchema).default([]),
  activities: z.array(activitySchema).default([]),
  /** Places found via free search (OpenStreetMap/Photon) that this trip uses. */
  customPlaces: z
    .array(z.object({ id: z.string().max(40), name: z.string().max(120), country: z.string().max(80), cc: z.string().max(3), lat: z.number(), lon: z.number() }))
    .max(40)
    .default([]),
  bookings: z.array(bookingSchema).default([]),
  journal: z.array(journalSchema).default([]),
  /** Present on group trips only. */
  group: groupSchema.nullable().default(null),
  /** Cover photo id (photo library); defaults to the first stop's photo. */
  cover: z.string().max(80).default(""),
  /** Free-text trip notes. */
  notes: z.string().max(4000).default(""),
  /** Planner preferences captured on Home (style, interests) – used by recommendations. */
  style: z.enum(["", "slow", "balanced", "fast"]).default(""),
  /** Recommendation ids the user dismissed for this trip. */
  dismissed: z.array(z.string()).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const tripInputSchema = tripSchema
  .pick({ name: true, startDate: true, originId: true, budget: true, currency: true, preferences: true, travellers: true })
  .partial({ travellers: true });

export type Stop = z.infer<typeof stopSchema>;
export type Trip = z.infer<typeof tripSchema>;
export type TripInput = z.infer<typeof tripInputSchema>;
export type TrainDetail = z.infer<typeof trainDetailSchema>;
export type PassRecord = z.infer<typeof passSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type SavedRoute = z.infer<typeof savedRouteSchema>;
export type Stay = z.infer<typeof staySchema>;
export type Activity = z.infer<typeof activitySchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type JournalEntry = z.infer<typeof journalSchema>;
export type Group = z.infer<typeof groupSchema>;
export type Member = z.infer<typeof memberSchema>;
export type Suggestion = z.infer<typeof suggestionSchema>;
export type GroupExpense = z.infer<typeof groupExpenseSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Attachment = z.infer<typeof attachmentSchema>;
export type GroupRole = (typeof groupRoles)[number];
export type ExpenseCategory = (typeof expenseCategories)[number];
export type BookingKind = (typeof bookingKinds)[number];
export type Preference = (typeof preferenceValues)[number];
