import { prisma } from "../../libs/prisma.client";
import {
  OrderStatus,
  Prisma,
  type PrimaryPropertyType,
} from "../../generated/prisma";
import type { PaginationQuery } from "../../validators/pagination.validator";
import type {
  PublicPropertyAvailabilityInput,
  PublicPropertySearchInput,
} from "../../validators/public-property.validator";
import { toSkipTake } from "../../utils/pagination";

const availableRoomFilter = (
  input: PublicPropertyAvailabilityInput,
): Prisma.RoomWhereInput => ({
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
});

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
                orderBy: [{ startDate: "asc" }, { id: "asc" }],
                select: {
                  id: true,
                  startDate: true,
                  changeType: true,
                  changeValue: true,
                  changeAction: true,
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
    const roomFilter = availableRoomFilter(input);
    const where: Prisma.PropertyWhereInput = {
      rooms: { some: roomFilter },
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
            where: roomFilter,
            select: {
              basePrice: true,
              peakSeasonRates: {
                where: {
                  startDate: { lt: input.endDate },
                  endDate: { gte: input.startDate },
                },
                orderBy: [{ startDate: "asc" }, { id: "asc" }],
                select: {
                  id: true,
                  startDate: true,
                  changeType: true,
                  changeValue: true,
                  changeAction: true,
                },
              },
            },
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

  async getPublicPropertyById(
    id: string,
    input: PublicPropertyAvailabilityInput,
  ) {
    return prisma.property.findUnique({
      where: { id },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            description: true,
            categoryType: true,
          },
        },
        pictures: {
          orderBy: [
            { isPrimary: "desc" },
            { createdAt: "asc" },
            { id: "asc" },
          ],
        },
        rooms: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          include: {
            pictures: {
              orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            },
            unavailabilities: {
              where: {
                startDate: { lt: input.endDate },
                endDate: { gte: input.startDate },
              },
              orderBy: [{ startDate: "asc" }, { id: "asc" }],
            },
            peakSeasonRates: {
              where: {
                startDate: { lt: input.endDate },
                endDate: { gte: input.startDate },
              },
              orderBy: [{ startDate: "asc" }, { id: "asc" }],
            },
          },
        },
        reviews: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });
  },
};

export default PublicPropertyRepository;
