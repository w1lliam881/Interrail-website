import { z } from "zod";

export const preferenceValues = ["city", "coast", "mountains", "culture", "food", "nightlife", "budget", "slow"] as const;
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
  /** Object path in the private "documents" bucket (signed-in users only). */
  filePath: z.string().max(400).default(""),
  fileName: z.string().max(200).default(""),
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
  source: z.enum(["user", "wikidata"]).default("user"),
  refId: z.string().max(40).default(""),
});

export const homewardChoices = ["auto", "fastest", "balanced", "split", "custom"] as const;
export const homewardSchema = z.object({
  /** Longest acceptable train day on the way home, in hours. */
  maxHours: z.number().min(2).max(30).default(8),
  /** The journey home may be split over several days (with overnight stops). */
  multiDay: z.boolean().default(true),
  /** Stops along the way are possible at all. */
  stopovers: z.boolean().default(true),
  /** auto = follow the recommendation; custom = the user's own stops (never replaced automatically unless the route changes). */
  choice: z.enum(homewardChoices).default("fastest"),
  /** Ids of the trip stops that belong to the journey home – always the last stops of the trip. */
  stopIds: z.array(z.string()).max(10).default([]),
  /** What the current homeward stops were computed for (last city + settings + choice). */
  key: z.string().max(300).default(""),
});

export const budgetLevels = ["budget", "normal", "comfort"] as const;
export const estimateCategories = ["stay", "food", "local", "activities", "other"] as const;
export const planningSchema = z.object({
  /** The trip ends back at the start (the return journey is part of the plan). */
  roundTrip: z.boolean().default(true),
  budgetLevel: z.enum(budgetLevels).default("normal"),
  /** User's own per-person, per-day amounts in the trip currency – override the model's defaults. */
  costs: z.object(Object.fromEntries(estimateCategories.map((c) => [c, z.number().min(0).max(100_000).optional()])) as Record<(typeof estimateCategories)[number], z.ZodOptional<z.ZodNumber>>).default({}),
  /** User's own estimate per seat reservation (trip currency). */
  reservationCost: z.number().min(0).max(10_000).nullable().default(null),
  /** Pass price entered by the user; never looked up. */
  passPrice: z.number().min(0).max(100_000).nullable().default(null),
  passPurchased: z.boolean().default(false),
  /** Interrail pass or ordinary tickets – decides how train costs are estimated. */
  travelMode: z.enum(["pass", "tickets"]).default("pass"),
  /** The journey home, planned as its own part of the trip (see features/trips/homeward). */
  homeward: homewardSchema.prefault({}),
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
  /** Planning settings (round trip, budget estimate assumptions, pass purchase). One jsonb column – easy to extend. */
  planning: planningSchema.prefault({}),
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
export type Planning = z.infer<typeof planningSchema>;
export type Homeward = z.infer<typeof homewardSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type ExpenseCategory = (typeof expenseCategories)[number];
export type BookingKind = (typeof bookingKinds)[number];
export type Preference = (typeof preferenceValues)[number];
