/**
 * Sample data for the Phase 1 prototype. Replaced by Supabase data in Phase 3.
 * Train times here are illustrative and marked "estimated" – never presented as confirmed schedules.
 */
export type Status = "confirmed" | "estimated" | "planned" | "unavailable";

export type Stop = {
  id: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  nights: number;
  arrival: string;
  image: string;
};

export type TrainLeg = {
  from: string;
  to: string;
  date: string;
  duration: string;
  operator: string;
  reservation: boolean;
  status: Status;
};

export type ExpenseCategory = "transport" | "accommodation" | "food" | "activities" | "other";

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;

export const sampleTrip = {
  id: "demo-trip",
  name: "Sommar genom Centraleuropa",
  start: "2027-06-28",
  end: "2027-07-14",
  currency: "SEK",
  budget: 14000,
  stops: [
    { id: "sto", city: "Stockholm", country: "SE", lat: 59.33, lon: 18.07, nights: 0, arrival: "2027-06-28", image: img("photo-1509356843151-3e7d96241e11") },
    { id: "cph", city: "Köpenhamn", country: "DK", lat: 55.68, lon: 12.57, nights: 2, arrival: "2027-06-28", image: img("photo-1513622470522-26c3c8a854bc") },
    { id: "ber", city: "Berlin", country: "DE", lat: 52.52, lon: 13.4, nights: 3, arrival: "2027-06-30", image: img("photo-1560969184-10fe8719e047") },
    { id: "prg", city: "Prag", country: "CZ", lat: 50.08, lon: 14.42, nights: 3, arrival: "2027-07-03", image: img("photo-1519677100203-a0e668c92439") },
    { id: "vie", city: "Wien", country: "AT", lat: 48.21, lon: 16.37, nights: 2, arrival: "2027-07-06", image: img("photo-1516550893923-42d28e5677af") },
    { id: "lju", city: "Ljubljana", country: "SI", lat: 46.06, lon: 14.51, nights: 2, arrival: "2027-07-08", image: img("photo-1574864745093-5566c5be5855") },
    { id: "vce", city: "Venedig", country: "IT", lat: 45.44, lon: 12.33, nights: 3, arrival: "2027-07-10", image: img("photo-1514890547357-a9ee288728e0") },
  ] satisfies Stop[],
  legs: [
    { from: "Stockholm", to: "Köpenhamn", date: "2027-06-28", duration: "5 h 15 min", operator: "SJ", reservation: true, status: "confirmed" },
    { from: "Köpenhamn", to: "Berlin", date: "2027-06-30", duration: "≈ 7 h", operator: "DSB / DB", reservation: false, status: "estimated" },
    { from: "Berlin", to: "Prag", date: "2027-07-03", duration: "≈ 4 h 30 min", operator: "DB / ČD", reservation: false, status: "estimated" },
  ] satisfies TrainLeg[],
  expenses: [
    { category: "transport", amount: 2400 },
    { category: "accommodation", amount: 3100 },
    { category: "food", amount: 950 },
    { category: "activities", amount: 420 },
    { category: "other", amount: 180 },
  ] satisfies { category: ExpenseCategory; amount: number }[],
};

export const highlightDestinations = [
  { city: "Prag", image: img("photo-1519677100203-a0e668c92439") },
  { city: "Venedig", image: img("photo-1514890547357-a9ee288728e0") },
  { city: "Wien", image: img("photo-1516550893923-42d28e5677af") },
  { city: "Berlin", image: img("photo-1560969184-10fe8719e047") },
];
