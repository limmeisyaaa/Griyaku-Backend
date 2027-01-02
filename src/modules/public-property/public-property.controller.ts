import type { Request, Response } from "express";
import AppError from "../../errors/app-error";
import { paginationQuerySchema } from "../../validators/pagination.validator";
import { publicPropertySearchSchema } from "../../validators/public-property.validator";
import PublicPropertyService from "./public-property.service";

const PublicPropertyController = {
  async getPublicProperties(_req: Request, res: Response): Promise<void> {
    const properties = await PublicPropertyService.getPublicProperties();
    res.status(200).send({
      message: "Public properties retrieved successfully!",
      data: properties,
    });
  },

  async getPublicPropertyByCategory(req: Request, res: Response): Promise<void> {
    const { category } = req.params;
    if (typeof category !== "string") {
      throw new AppError("Category is required!", 400);
    }
    const properties =
      await PublicPropertyService.getPublicPropertyByCategory(category);
    res.status(200).send({
      message: "Public properties retrieved successfully!",
      data: properties,
    });
  },

  async searchPublicProperties(req: Request, res: Response): Promise<void> {
    const input = publicPropertySearchSchema.parse(req.body);
    const query = paginationQuerySchema.parse(req.query);
    const result = await PublicPropertyService.searchPublicProperties(
      input,
      query,
    );
    res.status(200).send({
      message: "Public properties retrieved successfully!",
      ...result,
    });
  },

  async getPublicPropertyById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    if (typeof id !== "string") {
      throw new AppError("Property ID is required!", 400);
    }
    const { startDate, endDate, guests } = publicPropertySearchSchema.parse(
      req.query,
    );
    const property = await PublicPropertyService.getPublicPropertyById(id, {
      startDate,
      endDate,
      guests,
    });
    res.status(200).send({
      message: "Public property retrieved successfully!",
      data: property,
    });
  },
};

export default PublicPropertyController;