import type { Request, Response } from "express";
import AppError from "../../errors/app-error";
import { addRoomSchema } from "../../validators/add-property.validator";
import RoomsService from "./rooms.service";
import { editRoomSchema } from "../../validators/edit-property.validator";

const MAX_ROOM_PICTURES = 5;

const parseRequiredNumber = (value: unknown, field: string): number => {
  if (typeof value === "number") {
    if (Number.isFinite(value)) return value;
  } else if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  throw new AppError(`The '${field}' form field must be a valid number!`, 400);
};

const parsePictureIdsToDelete = (value: unknown): unknown => {
  if (value === undefined || value === "") return [];
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") {
    throw new AppError("'pictureIdsToDelete' must be a JSON array!", 400);
  }

  try {
    return JSON.parse(value);
  } catch {
    throw new AppError("'pictureIdsToDelete' must contain valid JSON!", 400);
  }
};

const RoomsController = {  
  async addRooms(req: Request, res: Response): Promise<void> {
    const propertyId = req.params.propertyId;
    if (typeof propertyId !== "string") {
      throw new AppError("Property ID is required!", 400);
    }

    const input = addRoomSchema.parse({
      ...req.body,
      basePrice: parseRequiredNumber(req.body?.basePrice, "basePrice"),
      capacity: parseRequiredNumber(req.body?.capacity, "capacity"),
    });
    const files = Array.isArray(req.files) ? req.files : [];
    const roomPictures = new Map<number, Express.Multer.File[]>();

    for (const file of files) {
      if (file.fieldname !== "roomPictures" && file.fieldname !== "roomPictures[0]") {
        throw new AppError(`Unexpected picture field '${file.fieldname}'!`, 400);
      }

      const pictures = roomPictures.get(0) ?? [];
      if (pictures.length >= MAX_ROOM_PICTURES) {
        throw new AppError("A room can have at most 5 pictures!", 400);
      }
      pictures.push(file);
      roomPictures.set(0, pictures);
    }

    const create = await RoomsService.create(
      input,
      propertyId,
      roomPictures,
    );

    res.status(201).send({
      message: "Room created successfully!",
      data: create,
    });
  },

  async editRooms(req: Request, res: Response): Promise<void> {
    const propertyId = req.params.propertyId;
    if (typeof propertyId !== "string") {
      throw new AppError("Property ID is required!", 400);
    }

    const input = editRoomSchema.parse({
      ...req.body,
      basePrice: parseRequiredNumber(req.body?.basePrice, "basePrice"),
      capacity: parseRequiredNumber(req.body?.capacity, "capacity"),
      pictureIdsToDelete: parsePictureIdsToDelete(
        req.body?.pictureIdsToDelete,
      ),
    });
    const files = Array.isArray(req.files) ? req.files : [];
    const roomPictures: Express.Multer.File[] = [];

    for (const file of files) {
      if (file.fieldname !== "roomPictures" && file.fieldname !== "roomPictures[0]") {
        throw new AppError(`Unexpected picture field '${file.fieldname}'!`, 400);
      }
      if (roomPictures.length >= MAX_ROOM_PICTURES) {
        throw new AppError("A room can have at most 5 pictures!", 400);
      }
      roomPictures.push(file);
    }

    const updated = await RoomsService.edit(
      propertyId,
      input,
      roomPictures,
    );

    res.status(200).send({
      message: "Room updated successfully!",
      data: updated,
    });
  },

  async deleteRooms(req: Request, res: Response): Promise<void> {
    const { roomId } = req.params;
    console.log("Deleting room with ID:", roomId); // Debugging log
    if (typeof roomId !== "string") {
      throw new AppError("Room ID is required!", 400);
    }
    await RoomsService.delete(req.auth.id, roomId);

    res.status(200).send({
      message: "Room and its pictures deleted successfully!",
    });
  },

};

export default RoomsController;
