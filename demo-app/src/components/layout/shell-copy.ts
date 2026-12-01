import { defineCopy } from "@/i18n/copy";

export const shellCopy = defineCopy({
  sv: {
    nav: { home: "Hem", explore: "Utforska", plan: "Planera resa", planShort: "Planera", trips: "Mina resor", hub: "Travel Hub", community: "Community" },
    tagline: "Din resa. Ditt sällskap. Ditt Europa.",
    search: "Sök",
    notifications: "Notiser",
    markAll: "Markera alla som lästa",
    noNotifications: "Inga notiser just nu.",
    demo: "Demo",
    demoTitle: "Det här är en demo",
    demoBody: "On The Rail Ultimate är en visningsdemo. Personer, inlägg, tider, priser och bokningar är påhittade och inget bokas eller betalas på riktigt. Allt du gör sparas bara i den här webbläsaren.",
    reset: "Återställ demon",
    resetConfirm: "Återställa all demodata till ursprungsläget? Dina ändringar i den här webbläsaren försvinner.",
    resetDone: "Demon är återställd",
    cancel: "Avbryt",
    profile: "Din profil",
    menu: "Meny",
    close: "Stäng",
    saved: "Sparat",
    passport: "Resepass",
    language: "Språk",
    skip: "Hoppa till innehållet",
    mainNav: "Huvudmeny",
    footer: "Fotografier från Wikimedia Commons (se Fotografier). Karta © OpenStreetMap-bidragsgivare, OpenFreeMap. Tågtider är ungefärliga och märkta som sådana; personer, priser och bokningar i demon är påhittade.",
    credits: "Fotografier",
    guide: "Reseguide",
    ago: { now: "nyss", m: (n: number) => `${n} min`, h: (n: number) => `${n} tim`, d: (n: number) => `${n} d` },
  },
  en: {
    nav: { home: "Home", explore: "Explore", plan: "Plan a Trip", planShort: "Plan", trips: "My Trips", hub: "Travel Hub", community: "Community" },
    tagline: "Your journey. Your people. Your Europe.",
    search: "Search",
    notifications: "Notifications",
    markAll: "Mark all as read",
    noNotifications: "No notifications right now.",
    demo: "Demo",
    demoTitle: "This is a demo",
    demoBody: "On The Rail Ultimate is a showcase demo. People, posts, times, prices and bookings are fictional and nothing is actually booked or paid. Everything you do is stored only in this browser.",
    reset: "Reset demo",
    resetConfirm: "Reset all demo data to its original state? Your changes in this browser will be lost.",
    resetDone: "The demo has been reset",
    cancel: "Cancel",
    profile: "Your profile",
    menu: "Menu",
    close: "Close",
    saved: "Saved",
    passport: "Travel passport",
    language: "Language",
    skip: "Skip to content",
    mainNav: "Main navigation",
    footer: "Photos from Wikimedia Commons (see Photo credits). Map © OpenStreetMap contributors, OpenFreeMap. Rail times are indicative and labelled as such; people, prices and bookings in the demo are fictional.",
    credits: "Photo credits",
    guide: "Travel guide",
    ago: { now: "just now", m: (n: number) => `${n}m`, h: (n: number) => `${n}h`, d: (n: number) => `${n}d` },
  },
});

export function ago(iso: string, a: { now: string; m: (n: number) => string; h: (n: number) => string; d: (n: number) => string }) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return a.now;
  if (s < 3600) return a.m(Math.floor(s / 60));
  if (s < 86400) return a.h(Math.floor(s / 3600));
  return a.d(Math.floor(s / 86400));
}
