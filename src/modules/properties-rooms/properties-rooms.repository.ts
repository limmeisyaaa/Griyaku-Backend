import { z } from "zod";
import { prisma } from "../../libs/prisma.client";
import { addPropertySchema } from "../../validators/add-property.validator";
import type { PaginationQuery } from "../../validators/pagination.validator";
import { toSkipTake } from "../../utils/pagination";

const PropertiesRoomsRepository = {
  async create(
    tenantId: string,
    propertyId: string,
    input: z.infer<typeof addPropertySchema>,
    propertyPictureUrls: string[],
    roomIds: string[],
    roomPictureUrls: string[][],
  ) {
    const { categoryId, rooms, ...propertyData } = input;

    return prisma.property.create({
      data: {
        id: propertyId,
        ...propertyData,
        tenant: { connect: { id: tenantId } },
        category: { connect: { id: categoryId } },
        pictures: {
          create: propertyPictureUrls.map((pictureUrl) => ({ pictureUrl })),
        },
        rooms: {
          create: rooms.map((room, index) => ({
            ...room,
            id: roomIds[index],
            pictures: {
              create: roomPictureUrls[index].map((pictureUrl) => ({ pictureUrl })),
            },
          })),
        },
      },
      include: {
        pictures: true,
        rooms: { include: { pictures: true } },
      },
    });
  },

  async getPropertiesForHomeByUser(userId: string, query: PaginationQuery) {
    const properties = await prisma.property.findMany({
      where: { tenantId: userId },
      orderBy: [
        { createdAt: query.order },
        { id: query.order },
      ],
      ...toSkipTake(query.page, query.limit),
      select: {
        id: true,
        name: true,
        category: {
          select: {
            name: true,
            categoryType: true,
          },
        },
        province: true,
        city: true,
        description: true,
        pictures: {
          select: { pictureUrl: true },
          orderBy: [
            { isPrimary: "desc" },
            { createdAt: "asc" },
            { id: "asc" },
          ],
          take: 1,
        },
        rooms: {
          select: { basePrice: true },
          orderBy: { basePrice: "asc" },
          take: 1,
        },
        _count: {
          select: { rooms: true },
        },
      },
    });

    return properties.map(({ pictures, rooms, _count, ...property }) => ({
      ...property,
      picture: pictures[0]?.pictureUrl ?? null,
      roomCount: _count.rooms,
      lowestRoomPrice: rooms[0] ? Number(rooms[0].basePrice) : null,
    }));
  },

  countPropertiesForHomeByUser(userId: string) {
    return prisma.property.count({
      where: { tenantId: userId },
    });
  },

  async getPropertyDetails(propertyId: string) {
    return prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        category: true,
        pictures: true,
        rooms: {
          include: { pictures: true },
        },
      },
    });
  }
};

export default PropertiesRoomsRepository;
