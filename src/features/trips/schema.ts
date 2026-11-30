import { z } from "zod";

export const preferenceValues = ["city", "coast", "mountains", "culture", "food", "nightlife", "budget", "slow"] as const;
export const currencyValues = ["SEK", "EUR", "NOK", "DKK", "GBP", "USD"] as const;

export const stopSchema = z.object({
  id: z.string(),
  destinationId: z.string(),
  nights: z.number().int().min(0).max(30),
  note: z.string().max(500).default(""),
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
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const tripInputSchema = tripSchema.pick({ name: true, startDate: true, originId: true, budget: true, currency: true, preferences: true });

export type Stop = z.infer<typeof stopSchema>;
export type Trip = z.infer<typeof tripSchema>;
export type TripInput = z.infer<typeof tripInputSchema>;
export type Preference = (typeof preferenceValues)[number];
