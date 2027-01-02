import type { Request, Response } from "express";
import AppError from "../../errors/app-error";
import { propertyCategorySchema } from "../../validators/property-category.validator";
import { paginationQuerySchema } from "../../validators/pagination.validator";
import PropertyCategoryService from "./property-category.service";

const PropertyCategoryController = {
  async getCategoryByUser(req: Request, res: Response): Promise<void> {
    const query = paginationQuerySchema.parse(req.query);
    const result = await PropertyCategoryService.getCategoryByUser(
      req.auth.id,
      query,
    );

    res.status(200).send({
      message: "Property categories retrieved successfully!",
      ...result,
    });
  },
  
  async addCategory(req: Request, res: Response): Promise<void> {
    const input = propertyCategorySchema.parse(req.body);
    const data = {
      ...input,
      userId: req.auth?.id,
    };
    const create = await PropertyCategoryService.createCategory(data);

    res.status(200).send({
      message: "Property category created successfully!",
      data: create,
    });
  },

  async deleteCategory(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    if (typeof id !== "string") {
      throw new AppError("Property category ID is required!", 400);
    }
    const deleted = await PropertyCategoryService.deleteCategory(id);

    res.status(200).send({
      message: "Property category deleted successfully!",
      data: deleted,
    });
  },

  async editCategory(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    if (typeof id !== "string") {
      throw new AppError("Property ID is required!", 400);
    }

    const input = propertyCategorySchema.parse(req.body);
    const updated = await PropertyCategoryService.editCategory(id, input);

    res.status(200).send({
      message: "Property category updated successfully!",
      data: updated,
    });
  }
};

export default PropertyCategoryController;
