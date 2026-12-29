import { z } from "zod";
import { optionalDateKey, requiredText } from "@/lib/validation";

export const taskInput = z.object({
  title: requiredText(200, "Écris la tâche à noter"),
  dueDate: optionalDateKey,
  isPrivate: z.boolean(),
});
