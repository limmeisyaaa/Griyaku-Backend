import PropertyCategoryRepository from "./property-category.repository";
import type { PaginationQuery } from "../../validators/pagination.validator";
import { buildMeta } from "../../utils/pagination";

const PropertyCategoryService = {
  async getCategoryByUser(userId: string, query: PaginationQuery) {
    const { data, total } = await PropertyCategoryRepository.getCategoryByUser(
      userId,
      query,
    );
    return {
      data,
      meta: buildMeta(query.page, query.limit, total),
    };
  },

  async createCategory(input: any) {
    return PropertyCategoryRepository.createCategory(input);
  },

  async deleteCategory(id: string) {
    return PropertyCategoryRepository.deleteCategory(id);
  },

  async editCategory(id: string, input: any) {
    return PropertyCategoryRepository.editCategory(id, input);
  },

};

export default PropertyCategoryService;
