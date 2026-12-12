import { z } from "zod";
import { OrderStatus } from "../generated/prisma";
import { paginationQuerySchema } from "./pagination.validator";

export const createOrderSchema = z
  .strictObject({
    roomId: z.uuid("Invalid room id!"),
    checkInDate: z.coerce.date().refine(
      (checkInDate) => {
        const today = new Date().setHours(0, 0, 0, 0);
        return checkInDate.getTime() >= today;
      },
      { error: "check in is over today!" },
    ),
    checkOutDate: z.coerce.date(),
    totalGuests: z.int().min(1, "total guest must be a minium of 1 guest!"),
  })
  .refine((data) => data.checkOutDate > data.checkInDate, {
    error: "order invalid, check out is before the check in date!",
    path: ["checkOutDate"],
  });

export const orderIdParamSchema = z.object({
  id: z.uuid("Invalid order id!"),
});

export const orderListQuerySchema = paginationQuerySchema.extend({
  sortBy: z.enum(["createdAt", "checkInDate", "totalPrice"]).default("createdAt"),
  status: z.enum(OrderStatus).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  orderNumber: z.string().trim().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
