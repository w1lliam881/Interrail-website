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
  bookings: z.array(bookingSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const tripInputSchema = tripSchema.pick({ name: true, startDate: true, originId: true, budget: true, currency: true, preferences: true });

export type Stop = z.infer<typeof stopSchema>;
export type Trip = z.infer<typeof tripSchema>;
export type TripInput = z.infer<typeof tripInputSchema>;
export type TrainDetail = z.infer<typeof trainDetailSchema>;
export type PassRecord = z.infer<typeof passSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type ExpenseCategory = (typeof expenseCategories)[number];
export type BookingKind = (typeof bookingKinds)[number];
export type Preference = (typeof preferenceValues)[number];
