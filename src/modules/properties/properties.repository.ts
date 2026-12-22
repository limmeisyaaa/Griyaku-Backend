import { z } from "zod";
import { prisma } from "../../libs/prisma.client";
import AppError from "../../errors/app-error";
import type { PaginationQuery } from "../../validators/pagination.validator";
import { toSkipTake } from "../../utils/pagination";
import { EditPropertySchema } from "../../validators/edit-property.validator";

const findCategoryForUser = async (userId: string, categoryId: string) => {
  const category = await prisma.propertyCategory.findFirst({
    where: { id: categoryId, userId },
    select: { id: true },
  });

  if (!category) {
    throw new AppError("Property category not found!", 404);
  }
};

const findDeletableProperty = async (userId: string, propertyId: string) => {
  const property = await prisma.property.findFirst({
    where: { id: propertyId, tenantId: userId },
    select: {
      id: true,
      rooms: {
        select: {
          _count: { select: { orders: true } },
        },
      },
    },
  });

  if (!property) {
    throw new AppError("Property not found!", 404);
  }

  if (property.rooms.some((room) => room._count.orders > 0)) {
    throw new AppError(
      "Property cannot be deleted because one or more rooms have orders!",
      409,
    );
  }

  return property;
};

const PropertiesRepository = {
  assertCategoryBelongsToUser(userId: string, categoryId: string) {
    return findCategoryForUser(userId, categoryId);
  },

  getPropertiesByUser(userId: string, query: PaginationQuery) {
    return prisma.property.findMany({
      where: { tenantId: userId },
      orderBy: [
        { createdAt: query.order },
        { id: query.order },
      ],
      ...toSkipTake(query.page, query.limit),
      include: {
        category: true,
        pictures: {
          orderBy: [
            { isPrimary: "desc" },
            { createdAt: "asc" },
            { id: "asc" },
          ],
        },
      },
    });
  },

  countPropertiesByUser(userId: string) {
    return prisma.property.count({
      where: { tenantId: userId },
    });
  },

  getPropertyDetails(userId: string, propertyId: string) {
    return prisma.property.findFirst({
      where: { id: propertyId, tenantId: userId },
      include: {
        category: true,
        pictures: {
          orderBy: [
            { isPrimary: "desc" },
            { createdAt: "asc" },
            { id: "asc" },
          ],
        },
      },
    });
  },

  async edit(
    userId: string,
    input: EditPropertySchema,
    pictureUrls: string[],
  ) {
    const { categoryId, pictureIdsToDelete, ...propertyData } = input;
    await findCategoryForUser(userId, categoryId);

    const property = await prisma.property.findFirst({
      where: { id: input.id, tenantId: userId },
      include: { pictures: true },
    });

    if (!property) {
      throw new AppError("Property not found!", 404);
    }

    const picturesToDelete = property.pictures.filter((picture) =>
      pictureIdsToDelete.includes(picture.id),
    );
    if (picturesToDelete.length !== pictureIdsToDelete.length) {
      throw new AppError(
        "One or more pictures do not belong to this property!",
        400,
      );
    }

    if (
      property.pictures.length - picturesToDelete.length + pictureUrls.length >
      3
    ) {
      throw new AppError("A property can have at most 3 pictures!", 400);
    }

    const updatedProperty = await prisma.$transaction(async (transaction) => {
      if (pictureIdsToDelete.length > 0) {
        await transaction.propertyPicture.deleteMany({
          where: {
            propertyId: input.id,
            id: { in: pictureIdsToDelete },
          },
        });
      }

      return transaction.property.update({
        where: { id: input.id },
        data: {
          ...propertyData,
          category: { connect: { id: categoryId } },
          pictures: {
            create: pictureUrls.map((pictureUrl) => ({ pictureUrl })),
          },
        },
        include: {
          category: true,
          pictures: true,
        },
      });
    });

    return {
      property: updatedProperty,
      deletedPictureUrls: picturesToDelete.map((picture) => picture.pictureUrl),
    };
  },

  getDeletableProperty(userId: string, propertyId: string) {
    return findDeletableProperty(userId, propertyId);
  },

  async delete(userId: string, propertyId: string) {
    const property = await findDeletableProperty(userId, propertyId);
    return prisma.property.delete({
      where: { id: property.id },
    });
  },
};

export default PropertiesRepository;
