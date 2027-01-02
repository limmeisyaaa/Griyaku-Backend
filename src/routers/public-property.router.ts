import { Router } from "express";
import PublicPropertyController from "../modules/public-property/public-property.controller";

const publicPropertyRouter = Router();

publicPropertyRouter.post(
  "/properties/search",
  PublicPropertyController.searchPublicProperties,
);

publicPropertyRouter.get(
  "/properties",
  PublicPropertyController.getPublicProperties,
);

publicPropertyRouter.get(
  "/properties/view/:id",
  PublicPropertyController.getPublicPropertyById,
);

publicPropertyRouter.get(
  "/properties/:category",
  PublicPropertyController.getPublicPropertyByCategory,
);

export default publicPropertyRouter;