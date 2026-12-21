import { prisma } from "../../libs/prisma.client";
import { Prisma, PropertyCategory } from "../../generated/prisma";

const PropertyCategoryRepository = {
  getCategoryByUser:async (userId: string) => {
    const categories = await prisma.propertyCategory.findMany({
      where: { userId },
      include: {
        _count: {
          select: { properties: true },
        },
      },
    });

    return categories.map(({ _count, ...category }) => ({
      ...category,
      propertyCount: _count.properties,
    }));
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
