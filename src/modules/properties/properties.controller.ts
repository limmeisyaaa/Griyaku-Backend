import type { Request, Response } from "express";
import AppError from "../../errors/app-error";
import { paginationQuerySchema } from "../../validators/pagination.validator";
import PropertiesService from "./properties.service";
import { editPropertySchema } from "../../validators/edit-property.validator";

const MAX_PROPERTY_PICTURES = 3;

const parseNullableNumber = (value: unknown, field: string): number | null => {
  if (value === null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") {
    throw new AppError(`The '${field}' field must be a number or empty!`, 400);
  }
  if (value.trim() === "") return null;

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new AppError(`The '${field}' field must be a valid number!`, 400);
  }
  return parsed;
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

const parsePropertyPictures = (req: Request): Express.Multer.File[] => {
  const files = Array.isArray(req.files) ? req.files : [];
  if (files.some((file) => file.fieldname !== "propertyPictures")) {
    throw new AppError("Unexpected picture field!", 400);
  }
  if (files.length > MAX_PROPERTY_PICTURES) {
    throw new AppError("A property can have at most 3 pictures!", 400);
  }
  return files;
};

const PropertiesController = {
  async getPropertiesByUser(req: Request, res: Response): Promise<void> {
    const query = paginationQuerySchema.parse(req.query);
    const result = await PropertiesService.getPropertiesByUser(
      req.auth.id,
      query,
    );
    res.status(200).send(result);
  },

  async getPropertyDetails(req: Request, res: Response): Promise<void> {
    const { propertyId } = req.params;
    if (typeof propertyId !== "string") {
      throw new AppError("Property ID is required!", 400);
    }
    const property = await PropertiesService.getPropertyDetails(
      req.auth.id,
      propertyId,
    );
    res.status(200).send({
      message: "Property details retrieved successfully!",
      data: property,
    });
  },

  async edit(req: Request, res: Response): Promise<void> {
    const input = editPropertySchema.parse({
      ...req.body,
      latitude: parseNullableNumber(req.body?.latitude, "latitude"),
      longitude: parseNullableNumber(req.body?.longitude, "longitude"),
      pictureIdsToDelete: parsePictureIdsToDelete(
        req.body?.pictureIdsToDelete,
      ),
    });
    const pictures = parsePropertyPictures(req);
    const property = await PropertiesService.edit(
      req.auth.id,
      input,
      pictures,
    );

    res.status(200).send({
      message: "Property updated successfully!",
      data: property,
    });
  },

  async delete(req: Request, res: Response): Promise<void> {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);
    const { propertyId } = req.params;
    if (typeof propertyId !== "string") {
      throw new AppError("Property ID is required!", 400);
    }

    await PropertiesService.delete(req.auth.id, propertyId);
    res.status(200).send({
      message: "Property deleted successfully!",
    });
  },
};

export default PropertiesController;
