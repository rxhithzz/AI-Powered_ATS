import { z } from "zod";

export const scheduleInterviewSchema = z.object({
  scheduledAt: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "scheduledAt must be a valid ISO date-time string",
    })
    .refine((val) => new Date(val).getTime() > Date.now(), {
      message: "scheduledAt must be in the future",
    }),
  durationMinutes: z.coerce
    .number()
    .int("durationMinutes must be an integer")
    .min(15, "durationMinutes must be at least 15")
    .max(180, "durationMinutes cannot exceed 180"),
  location: z
    .string()
    .trim()
    .min(1, "location or meeting link is required"),
});

export type ScheduleInterviewInput = z.infer<typeof scheduleInterviewSchema>;
