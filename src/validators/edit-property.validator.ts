import { z } from "zod";

export const editRoomSchema = z.object({
  id: z.string().uuid("Room ID must be a valid UUID!"),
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
  pictureIdsToDelete: z.array(
    z.string().uuid("Picture ID must be a valid UUID!"),
  ).default([]),
});

export const editPropertySchema = z.object({
  id: z.string().uuid("Property ID must be a valid UUID!"),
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
  pictureIdsToDelete: z.array(
    z.string().uuid("Picture ID must be a valid UUID!"),
  ).default([]),
});

export type EditRoomSchema = z.infer<typeof editRoomSchema>;
export type EditPropertySchema = z.infer<typeof editPropertySchema>;