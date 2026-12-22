import { Router } from "express";
import { UserRole } from "../generated/prisma";
import { roleGuard, verifyAccessToken } from "../middlewares/auth.middleware";
import { imageUploader } from "../middlewares/uploader.middleware";
import PropertiesController from "../modules/properties/properties.controller";

const propertiesRouter = Router();

propertiesRouter.get(
  "/",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PropertiesController.getPropertiesByUser,
);

propertiesRouter.get(
  "/:propertyId",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PropertiesController.getPropertyDetails,
);

propertiesRouter.patch(
  "/edit",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  imageUploader().any(),
  PropertiesController.edit,
);

propertiesRouter.delete(
  "/delete/:propertyId",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PropertiesController.delete,
);

export default propertiesRouter;
