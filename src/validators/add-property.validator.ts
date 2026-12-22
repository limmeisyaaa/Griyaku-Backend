import { z } from "zod";

export const addRoomSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Room name is required!")
    .max(255, "Room name must be at most 255 characters long!"),
  description: z.string().trim().nullable().optional(),
  basePrice: z
    .number()
    .finite()
    .positive("Room base price must be greater than zero!")
    .max(9_999_999_999.99, "Room base price is too large!"),
  capacity: z
    .number()
    .int("Room capacity must be an integer!")
    .positive("Room capacity must be greater than zero!"),
});

export const addPropertyRoomsSchema = z.strictObject({
  categoryId: z.string().uuid("Category ID must be a valid UUID!"),
  name: z
    .string()
    .trim()
    .min(1, "Property name is required!")
    .max(255, "Property name must be at most 255 characters long!"),
  description: z.string().trim().min(10, "Property description is required!"),
  province: z
    .string()
    .trim()
    .min(1, "Province is required!")
    .max(100, "Province must be at most 100 characters long!"),
  city: z
    .string()
    .trim()
    .min(1, "City is required!")
    .max(100, "City must be at most 100 characters long!"),
  address: z.string().trim().min(1, "Address is required!"),
  latitude: z.number().finite().min(-90).max(90).nullable(),
  longitude: z.number().finite().min(-180).max(180).nullable(),
  rooms: z
    .array(addRoomSchema)
    .min(1, "Add at least one room to the property!"),
});

export type AddRoomSchema = z.infer<typeof addRoomSchema>;
export type AddPropertyRoomsSchema = z.infer<typeof addPropertyRoomsSchema>;