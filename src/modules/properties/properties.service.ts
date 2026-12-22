import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  deleteCloudinaryImagesByUrl,
  deletePropertyFolder,
  uploadPropertiesPicture,
} from "../cloudinary/cloudinary.service";
import AppError from "../../errors/app-error";
import type { PaginationQuery } from "../../validators/pagination.validator";
import { buildMeta } from "../../utils/pagination";
import PropertiesRepository from "./properties.repository";
import { EditPropertySchema } from "../../validators/edit-property.validator";

const PropertiesService = {
  async getPropertiesByUser(userId: string, query: PaginationQuery) {
    const [properties, total] = await Promise.all([
      PropertiesRepository.getPropertiesByUser(userId, query),
      PropertiesRepository.countPropertiesByUser(userId),
    ]);

    return {
      properties,
      meta: buildMeta(query.page, query.limit, total),
    };
  },

  async getPropertyDetails(userId: string, propertyId: string) {
    const property = await PropertiesRepository.getPropertyDetails(
      userId,
      propertyId,
    );
    if (!property) {
      throw new AppError("Property not found!", 404);
    }
    return property;
  },

  async edit(
    userId: string,
    input: EditPropertySchema,
    pictures: Express.Multer.File[],
  ) {
    const pictureUrls: string[] = [];
    for (const picture of pictures) {
      pictureUrls.push(await uploadPropertiesPicture(picture, input.id));
    }

    const { property, deletedPictureUrls } = await PropertiesRepository.edit(
      userId,
      input,
      pictureUrls,
    );
    await deleteCloudinaryImagesByUrl(deletedPictureUrls);
    return property;
  },

  async delete(userId: string, propertyId: string): Promise<void> {
    await PropertiesRepository.getDeletableProperty(userId, propertyId);
    await deletePropertyFolder(propertyId);
    await PropertiesRepository.delete(userId, propertyId);
  },
};

export default PropertiesService;
