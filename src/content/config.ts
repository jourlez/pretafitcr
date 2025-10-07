import { defineCollection, z } from 'astro:content';

// Reviews collection schema
const reviewsCollection = defineCollection({
  type: 'data',
  schema: z.object({
    id: z.string(),
    name: z.string().min(1),
    rating: z.number().min(1).max(5),
    text: z.string().min(1),
    date: z.string(),
  }),
});

// Schedules collection schema
const schedulesCollection = defineCollection({
  type: 'data',
  schema: z.object({
    dayLetter: z.string(),
    dayName: z.string(),
    morningTimes: z.array(z.string()),
    afternoonTimes: z.array(z.string()),
  }),
});

// Plans collection schema
const plansCollection = defineCollection({
  type: 'data',
  schema: z.object({
    id: z.string(),
    name: z.string(),
    price: z.number().positive(),
    sessionsPerWeek: z.number().int().positive(),
    validity: z.string(),
    note: z.string().optional(),
    features: z.array(z.string()).optional(),
    popular: z.boolean().optional(),
    isCouplePrice: z.boolean().optional(),
  }),
});

export const collections = {
  reviews: reviewsCollection,
  schedules: schedulesCollection,
  plans: plansCollection,
};
