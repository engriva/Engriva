import { pgTable, serial, text, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const cartTable = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  productName: text("product_name").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
  imageUrl: text("image_url").notNull(),
});

export const insertCartSchema = createInsertSchema(cartTable).omit({ id: true });
export type InsertCartItem = z.infer<typeof insertCartSchema>;
export type CartItem = typeof cartTable.$inferSelect;
