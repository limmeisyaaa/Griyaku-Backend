import PropertyCategoryRepository from "./property-category.repository";

const PropertyCategoryService = {
  async getCategoryByUser(userId: string) {
    return PropertyCategoryRepository.getCategoryByUser(userId);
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
