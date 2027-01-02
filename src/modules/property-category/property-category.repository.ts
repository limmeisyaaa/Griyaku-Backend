import { prisma } from "../../libs/prisma.client";
import { Prisma, PropertyCategory } from "../../generated/prisma";
import type { PaginationQuery } from "../../validators/pagination.validator";
import { toSkipTake } from "../../utils/pagination";

const PropertyCategoryRepository = {
  async getCategoryByUser(userId: string, query: PaginationQuery) {
    const where = { userId };
    const [categories, total] = await Promise.all([
      prisma.propertyCategory.findMany({
        where,
        orderBy: [{ createdAt: query.order }, { id: query.order }],
        ...toSkipTake(query.page, query.limit),
        include: {
          _count: {
            select: { properties: true },
          },
        },
      }),
      prisma.propertyCategory.count({ where }),
    ]);

    return {
      data: categories.map(({ _count, ...category }) => ({
        ...category,
        propertyCount: _count.properties,
      })),
      total,
    };
  },
  
  createCategory: async (data: Prisma.PropertyCategoryUncheckedCreateInput): Promise<PropertyCategory> => {
    return prisma.propertyCategory.create({
      data,
    });
  },

  deleteCategory: async (id: string): Promise<PropertyCategory | null> => {
    return prisma.propertyCategory.delete({
      where: { id },
    });
  },

  editCategory: async (id: string, input: Prisma.PropertyCategoryUpdateArgs): Promise<PropertyCategory | null> => {
    return prisma.propertyCategory.update({
      where: { id },
      data: input,
    });
  }
};

export default PropertyCategoryRepository;
