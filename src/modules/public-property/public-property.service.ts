import { PrimaryPropertyType } from "../../generated/prisma";
import AppError from "../../errors/app-error";
import type { PaginationQuery } from "../../validators/pagination.validator";
import type { PublicPropertySearchInput } from "../../validators/public-property.validator";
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

const buildPublicProperties = async (
  categoryType?: PrimaryPropertyType,
) => {
    const { properties, reviews } =
      await PublicPropertyRepository.getPublicProperties(getToday(), categoryType);
    const reviewsByPropertyId = new Map(
      reviews.map((review) => [review.propertyId, review]),
    );

    const mappedProperties = properties.map((property) => {
      const review = reviewsByPropertyId.get(property.id);
      const rooms = property.rooms.map((room) => {
        const basePrice = Number(room.basePrice);
        const rate = room.peakSeasonRates[0];
        const price = rate
          ? basePrice +
            (rate.changeType === "NOMINAL"
              ? Number(rate.changeValue)
              : (basePrice * Number(rate.changeValue)) / 100)
          : basePrice;

        return {
          basePrice,
          price,
          priceDropped: price < basePrice,
          rateCreatedAt: rate?.createdAt ?? null,
        };
      });
      const basePrices = rooms.map((room) => room.basePrice);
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
        baseBestPrice:
          basePrices.length > 0 ? Math.min(...basePrices) : null,
        currentBestPrice:
          currentPrices.length > 0 ? Math.min(...currentPrices) : null,
      };
    });

    const toPropertySummary = (
      property: (typeof mappedProperties)[number],
      bestPrice: number | null,
    ) => ({
      ...property.data,
      bestPrice,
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
          (left.baseBestPrice ?? Number.POSITIVE_INFINITY) -
            (right.baseBestPrice ?? Number.POSITIVE_INFINITY) ||
          right.createdAt.getTime() - left.createdAt.getTime(),
      );

    return {
      popularProperties: popularCandidates
        .slice(0, 8)
        .map((property) =>
          toPropertySummary(property, property.baseBestPrice),
        ),
      priceDrop: [
        ...priceDropCandidates.map((property) =>
          toPropertySummary(property, property.currentBestPrice),
        ),
        ...lowestPriceCandidates
          .slice(0, 10 - priceDropCandidates.length)
          .map((property) =>
            toPropertySummary(property, property.baseBestPrice),
          ),
      ],
      newListings: mappedProperties.map(
        (property) => toPropertySummary(property, property.baseBestPrice),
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
        bestPrice: property.rooms[0]
          ? Number(property.rooms[0].basePrice)
          : null,
      })),
      meta: buildMeta(query.page, query.limit, total),
    };
  },
};

export default PublicPropertyService;
