import {
  PriceChangeAction,
  PriceChangeType,
  PrimaryPropertyType,
  type PeakSeasonRate,
} from "../../generated/prisma";
import AppError from "../../errors/app-error";
import type { PaginationQuery } from "../../validators/pagination.validator";
import type {
  PublicPropertyAvailabilityInput,
  PublicPropertySearchInput,
} from "../../validators/public-property.validator";
import { buildMeta } from "../../utils/pagination";
import PublicPropertyRepository from "./public-property.repository";

const categoryTypeByParam: Record<string, PrimaryPropertyType> = {
  villa: PrimaryPropertyType.VILLA,
  apartment: PrimaryPropertyType.APARTMENT,
  "guest house": PrimaryPropertyType.HOUSE,
};

const getToday = (): Date => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
};

type PriceRate = Pick<
  PeakSeasonRate,
  | "id"
  | "startDate"
  | "changeType"
  | "changeValue"
  | "changeAction"
>;

const getClosestPeakSeasonRate = <Rate extends PriceRate>(
  rates: Rate[],
  startDate: Date,
): Rate | undefined =>
  rates.reduce<Rate | undefined>((closest, rate) => {
    if (!closest) {
      return rate;
    }

    const distance = Math.abs(rate.startDate.getTime() - startDate.getTime());
    const closestDistance = Math.abs(
      closest.startDate.getTime() - startDate.getTime(),
    );

    if (
      distance < closestDistance ||
      (distance === closestDistance &&
        (rate.startDate.getTime() < closest.startDate.getTime() ||
          (rate.startDate.getTime() === closest.startDate.getTime() &&
            rate.id < closest.id)))
    ) {
      return rate;
    }

    return closest;
  }, undefined);

const calculateBasePrice = (basePrice: number, rate?: PriceRate): number => {
  if (!rate) {
    return basePrice;
  }

  const changeValue = Number(rate.changeValue);
  const adjustment =
    rate.changeType === PriceChangeType.NOMINAL
      ? changeValue
      : (basePrice * changeValue) / 100;

  return rate.changeAction === PriceChangeAction.INCREASE
    ? basePrice + adjustment
    : basePrice - adjustment;
};

const buildPublicProperties = async (
  categoryType?: PrimaryPropertyType,
) => {
    const today = getToday();
    const { properties, reviews } =
      await PublicPropertyRepository.getPublicProperties(today, categoryType);
    const reviewsByPropertyId = new Map(
      reviews.map((review) => [review.propertyId, review]),
    );

    const mappedProperties = properties.map((property) => {
      const review = reviewsByPropertyId.get(property.id);
      const rooms = property.rooms.map((room) => {
        const originalBasePrice = Number(room.basePrice);
        const rate = getClosestPeakSeasonRate(room.peakSeasonRates, today);
        const price = calculateBasePrice(originalBasePrice, rate);

        return {
          basePrice: originalBasePrice,
          price,
          priceDropped: price < originalBasePrice,
          rateCreatedAt: rate?.createdAt ?? null,
        };
      });
      const currentPrices = rooms.map((room) => room.price);
      const priceDropDate = rooms
        .filter((room) => room.priceDropped)
        .reduce<Date | null>(
          (latest, room) =>
            room.rateCreatedAt &&
            (!latest || room.rateCreatedAt > latest)
              ? room.rateCreatedAt
              : latest,
          null,
        );

      return {
        data: {
          propertyId: property.id,
          name: property.name,
          address: property.address,
          city: property.city,
          province: property.province,
          category: property.category,
          propertyPicture: property.pictures[0]?.pictureUrl ?? null,
          rating: review?._avg.rating ?? null,
        },
        reviewCount: review?._count.rating ?? 0,
        createdAt: property.createdAt,
        priceDropDate,
        bestPrice:
          currentPrices.length > 0 ? Math.min(...currentPrices) : null,
      };
    });

    const toPropertySummary = (property: (typeof mappedProperties)[number]) => ({
      ...property.data,
      bestPrice: property.bestPrice,
    });

    const mostReviewedProperties = mappedProperties
      .filter((property) => property.reviewCount > 0)
      .sort(
        (left, right) =>
          right.reviewCount - left.reviewCount ||
          right.createdAt.getTime() - left.createdAt.getTime(),
      );
    const popularPropertyIds = new Set(
      mostReviewedProperties.map((property) => property.data.propertyId),
    );
    const popularCandidates = [
      ...mostReviewedProperties,
      ...mappedProperties.filter(
        (property) => !popularPropertyIds.has(property.data.propertyId),
      ),
    ];

    const priceDropCandidates = mappedProperties
      .filter((property) => property.priceDropDate !== null)
      .sort(
        (left, right) =>
          (right.priceDropDate?.getTime() ?? 0) -
          (left.priceDropDate?.getTime() ?? 0),
      )
      .slice(0, 10);
    const priceDropPropertyIds = new Set(
      priceDropCandidates.map((property) => property.data.propertyId),
    );
    const lowestPriceCandidates = mappedProperties
      .filter(
        (property) => !priceDropPropertyIds.has(property.data.propertyId),
      )
      .sort(
        (left, right) =>
          (left.bestPrice ?? Number.POSITIVE_INFINITY) -
            (right.bestPrice ?? Number.POSITIVE_INFINITY) ||
          right.createdAt.getTime() - left.createdAt.getTime(),
      );

    return {
      popularProperties: popularCandidates
        .slice(0, 8)
        .map(toPropertySummary),
      priceDrop: [
        ...priceDropCandidates.map(toPropertySummary),
        ...lowestPriceCandidates
          .slice(0, 10 - priceDropCandidates.length)
          .map(toPropertySummary),
      ],
      newListings: mappedProperties.map(
        toPropertySummary,
      ).slice(0, 10),
    };
};

const PublicPropertyService = {
  getPublicProperties() {
    return buildPublicProperties();
  },

  getPublicPropertyByCategory(category: string) {
    const normalizedCategory = category
      .trim()
      .toLowerCase()
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ");
    const categoryType = categoryTypeByParam[normalizedCategory];
    if (!categoryType) {
      throw new AppError(
        "Category must be villa, apartment, or guest house!",
        400,
      );
    }

    return buildPublicProperties(categoryType);
  },

  async getPublicPropertyById(
    id: string,
    input: PublicPropertyAvailabilityInput,
  ) {
    const property = await PublicPropertyRepository.getPublicPropertyById(
      id,
      input,
    );
    if (!property) {
      throw new AppError("Property not found!", 404);
    }
    return {
      ...property,
      rooms: property.rooms.map((room) => ({
        ...room,
        basePrice: calculateBasePrice(
          Number(room.basePrice),
          getClosestPeakSeasonRate(room.peakSeasonRates, input.startDate),
        ),
      })),
    };
  },

  async searchPublicProperties(
    input: PublicPropertySearchInput,
    query: PaginationQuery,
  ) {
    const { properties, reviews, total } =
      await PublicPropertyRepository.searchAvailableProperties(input, query);
    const ratingsByPropertyId = new Map(
      reviews.map((review) => [review.propertyId, review._avg.rating]),
    );

    return {
      data: properties.map((property) => ({
        propertyId: property.id,
        name: property.name,
        address: property.address,
        city: property.city,
        province: property.province,
        category: property.category,
        propertyPicture: property.pictures[0]?.pictureUrl ?? null,
        rating: ratingsByPropertyId.get(property.id) ?? null,
        bestPrice:
          property.rooms.length > 0
            ? Math.min(
                ...property.rooms.map((room) =>
                  calculateBasePrice(
                    Number(room.basePrice),
                    getClosestPeakSeasonRate(
                      room.peakSeasonRates,
                      input.startDate,
                    ),
                  ),
                ),
              )
            : null,
      })),
      meta: buildMeta(query.page, query.limit, total),
    };
  },
};

export default PublicPropertyService;
