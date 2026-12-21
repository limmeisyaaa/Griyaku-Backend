import { z } from "zod";
import { randomUUID } from "node:crypto";
import { uploadPropertiesPicture, uploadRoomsPicture } from "../cloudinary/cloudinary.service";
import { addPropertySchema } from "../../validators/add-property.validator";
import type { PaginationQuery } from "../../validators/pagination.validator";
import { buildMeta } from "../../utils/pagination";
import PropertiesRoomsRepository from "./properties-rooms.repository";
import AppError from "../../errors/app-error";

const PropertiesRoomsService = {
  async create(
    tenantId: string,
    input: z.infer<typeof addPropertySchema>,
    propertyPictures: Express.Multer.File[],
    roomPictures: Map<number, Express.Multer.File[]>,
  ) {
    const propertyId = randomUUID();
    const roomIds = input.rooms.map(() => randomUUID());

    const propertyPictureUrls: string[] = [];
    for (const picture of propertyPictures) {
      propertyPictureUrls.push(await uploadPropertiesPicture(picture, propertyId));
    }

    const roomPictureUrls: string[][] = [];
    for (const [index, roomId] of roomIds.entries()) {
      const pictureUrls: string[] = [];
      for (const picture of roomPictures.get(index) ?? []) {
        pictureUrls.push(await uploadRoomsPicture(picture, propertyId, roomId));
      }
      roomPictureUrls.push(pictureUrls);
    }

    return PropertiesRoomsRepository.create(
      tenantId,
      propertyId,
      input,
      propertyPictureUrls,
      roomIds,
      roomPictureUrls,
    );
  },

  async getPropertiesForHomeByUser(userId: string, query: PaginationQuery) {
    const [properties, total] = await Promise.all([
      PropertiesRoomsRepository.getPropertiesForHomeByUser(userId, query),
      PropertiesRoomsRepository.countPropertiesForHomeByUser(userId),
    ]);

    return {
      properties,
      meta: buildMeta(query.page, query.limit, total),
    };
  },

  async getPropertyDetails(propertyId: string) {
    const propertyDetails = await PropertiesRoomsRepository.getPropertyDetails(propertyId);
    if (!propertyDetails) {
      throw new AppError("Property not found!", 404);
    }
    return propertyDetails;
  }
};

export default PropertiesRoomsService;
