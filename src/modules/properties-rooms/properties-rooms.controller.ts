import type { Request, Response } from "express";
import AppError from "../../errors/app-error";
import PropertiesRoomsService from "./properties-rooms.service";
import { addPropertyRoomsSchema } from "../../validators/add-property.validator";
import { paginationQuerySchema } from "../../validators/pagination.validator";

const MAX_PROPERTY_PICTURES = 3;
const MAX_ROOM_PICTURES = 5;

const parseNullableNumber = (value: unknown, field: string): number | null => {
  if (typeof value !== "string") {
    throw new AppError(`The '${field}' form field must be a number or empty!`, 400);
  }
  if (value.trim() === "") return null;

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new AppError(`The '${field}' form field must be a valid number!`, 400);
  }
  return parsed;
};

const parseRooms = (value: unknown): unknown => {
  if (typeof value !== "string") {
    throw new AppError("The 'rooms' form field must contain a JSON array!", 400);
  }

  try {
    return JSON.parse(value);
  } catch {
    throw new AppError("The 'rooms' form field must contain valid JSON!", 400);
  }
};

const PropertiesRoomsController = {  
  async getPropertiesByUser(req: Request, res: Response): Promise<void> {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);
    const pagination = paginationQuerySchema.parse(req.query);
    const query = { ...pagination, limit: Math.min(pagination.limit, 2) };
    const result = await PropertiesRoomsService.getPropertiesForHomeByUser(
      req.auth.id,
      query,
    );
    res.status(200).send(result);
  },

  async addProperty(req: Request, res: Response): Promise<void> {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);

    const input = addPropertyRoomsSchema.parse({
      ...req.body,
      latitude: parseNullableNumber(req.body?.latitude, "latitude"),
      longitude: parseNullableNumber(req.body?.longitude, "longitude"),
      rooms: parseRooms(req.body?.rooms),
    });
    const files = Array.isArray(req.files) ? req.files : [];
    const propertyPictures: Express.Multer.File[] = [];
    const roomPictures = new Map<number, Express.Multer.File[]>();

    for (const file of files) {
      if (file.fieldname === "propertyPictures") {
        if (propertyPictures.length >= MAX_PROPERTY_PICTURES) {
          throw new AppError("A property can have at most 3 pictures!", 400);
        }
        propertyPictures.push(file);
        continue;
      }

      const roomMatch = /^roomPictures\[(\d+)\]$/.exec(file.fieldname);
      if (!roomMatch) {
        throw new AppError(`Unexpected picture field '${file.fieldname}'!`, 400);
      }

      const roomIndex = Number(roomMatch[1]);
      if (roomIndex >= input.rooms.length) {
        throw new AppError(`Room picture index ${roomIndex} does not match a room in 'rooms'!`, 400);
      }

      const pictures = roomPictures.get(roomIndex) ?? [];
      if (pictures.length >= MAX_ROOM_PICTURES) {
        throw new AppError("A room can have at most 5 pictures!", 400);
      }
      pictures.push(file);
      roomPictures.set(roomIndex, pictures);
    }

    const create = await PropertiesRoomsService.create(
      req.auth.id,
      input,
      propertyPictures,
      roomPictures,
    );

    res.status(200).send({
      message: "Property created successfully!",
    });
  },

  async getPropertyDetails(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const propertyDetails = await PropertiesRoomsService.getPropertyDetails(id);
    res.status(200).send({
      message: "Property details retrieved successfully!",
      data: propertyDetails,
    });
  },
};

export default PropertiesRoomsController;
