import { prisma } from "../../libs/prisma.client";
import {
  OrderStatus,
  Prisma,
  type PrimaryPropertyType,
} from "../../generated/prisma";
import type { PaginationQuery } from "../../validators/pagination.validator";
import type { PublicPropertySearchInput } from "../../validators/public-property.validator";
import { toSkipTake } from "../../utils/pagination";

const PublicPropertyRepository = {
  async getPublicProperties(today: Date, categoryType?: PrimaryPropertyType) {
    const [properties, reviews] = await Promise.all([
      prisma.property.findMany({
        where: categoryType
          ? { category: { is: { categoryType } } }
          : undefined,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          name: true,
          address: true,
          city: true,
          province: true,
          createdAt: true,
          category: {
            select: {
              name: true,
              categoryType: true,
            },
          },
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
            select: {
              basePrice: true,
              peakSeasonRates: {
                where: {
                  startDate: { lte: today },
                  endDate: { gte: today },
                },
                orderBy: { createdAt: "desc" },
                select: {
                  changeType: true,
                  changeValue: true,
                  createdAt: true,
                },
              },
            },
          },
        },
      }),
      prisma.review.groupBy({
        where: categoryType
          ? {
              property: {
                category: { is: { categoryType } },
              },
            }
          : undefined,
        by: ["propertyId"],
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    return { properties, reviews };
  },

  async searchAvailableProperties(
    input: PublicPropertySearchInput,
    query: PaginationQuery,
  ) {
    const availableRoomFilter = {
      capacity: { gte: input.guests },
      orders: {
        none: {
          status: { not: OrderStatus.CANCELLED },
          checkInDate: { lt: input.endDate },
          checkOutDate: { gt: input.startDate },
        },
      },
      unavailabilities: {
        none: {
          startDate: { lt: input.endDate },
          endDate: { gte: input.startDate },
        },
      },
    };
    const where: Prisma.PropertyWhereInput = {
      rooms: { some: availableRoomFilter },
      ...(input.searchValue
        ? {
            OR: [
              {
                name: {
                  contains: input.searchValue,
                  mode: "insensitive",
                },
              },
              {
                city: {
                  contains: input.searchValue,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };

    const [properties, total] = await Promise.all([
      prisma.property.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...toSkipTake(query.page, query.limit),
        select: {
          id: true,
          name: true,
          address: true,
          city: true,
          province: true,
          category: {
            select: {
              name: true,
              categoryType: true,
            },
          },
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
            where: availableRoomFilter,
            orderBy: { basePrice: "asc" },
            take: 1,
            select: { basePrice: true },
          },
        },
      }),
      prisma.property.count({ where }),
    ]);
    const reviews =
      properties.length > 0
        ? await prisma.review.groupBy({
            by: ["propertyId"],
            where: {
              propertyId: { in: properties.map((property) => property.id) },
            },
            _avg: { rating: true },
          })
        : [];

    return { properties, reviews, total };
  },
};

export default PublicPropertyRepository;
