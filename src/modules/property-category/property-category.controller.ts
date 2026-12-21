import type { Request, Response } from "express";
import AppError from "../../errors/app-error";
import { propertyCategorySchema } from "../../validators/property-category.validator";
import PropertyCategoryService from "./property-category.service";

const PropertyCategoryController = {
  async getCategoryByUser(req: Request, res: Response): Promise<void> {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);
    const categories = await PropertyCategoryService.getCategoryByUser(req.auth.id);

    res.status(200).send({
      message: "Property categories retrieved successfully!",
      data: categories,
    });
  },
  
  async addCategory(req: Request, res: Response): Promise<void> {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);
    const input = propertyCategorySchema.parse(req.body);
    const create = await PropertyCategoryService.createCategory(req.auth.id, input);

    res.status(200).send({
      message: "Property category created successfully!",
      data: create,
    });
  },

  async deleteCategory(req: Request, res: Response): Promise<void> {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);
    const { id } = req.params;
    const deleted = await PropertyCategoryService.deleteCategory(id);

    res.status(200).send({
      message: "Property category deleted successfully!",
      data: deleted,
    });
  },

  async editCategory(req: Request, res: Response): Promise<void> {
    if (!req.auth) throw new AppError("Unauthorized access!", 401);
    const { id } = req.params;
    const input = propertyCategorySchema.parse(req.body);
    const updated = await PropertyCategoryService.editCategory(id, input);

    res.status(200).send({
      message: "Property category updated successfully!",
      data: updated,
    });
  }
};

export default PropertyCategoryController;
