import { z } from "zod";

/** Guide content for one destination (Wikipedia summary, notable places from Wikidata, links). */
export const detailsSchema = z.object({
  qid: z.string().nullable(),
  summary: z.object({ sv: z.string().nullable(), en: z.string().nullable() }),
  wiki: z.object({ sv: z.string().nullable(), en: z.string().nullable() }),
  website: z.string().nullable(),
  wikivoyage: z.object({ sv: z.string().nullable(), en: z.string().nullable() }),
  attractions: z.array(
    z.object({
      qid: z.string(),
      type: z.string(),
      label: z.object({ sv: z.string(), en: z.string() }),
      lat: z.number().nullable(),
      lon: z.number().nullable(),
      wiki: z.object({ en: z.string().nullable(), sv: z.string().nullable() }),
    }),
  ),
});
export type DestinationDetails = z.infer<typeof detailsSchema>;
