import { pgTable, text, jsonb } from "drizzle-orm/pg-core";
export const plans = pgTable("plans", {
  key: text("key").primaryKey(),
  data: jsonb("data").notNull(),
});
