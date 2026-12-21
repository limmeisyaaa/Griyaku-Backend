import { Router } from "express";
import { UserRole } from "../generated/prisma";
import { roleGuard, verifyAccessToken } from "../middlewares/auth.middleware";
import { imageUploader } from "../middlewares/uploader.middleware";
import PropertiesRoomsController from "../modules/properties-rooms/properties-rooms.controller";

const propertiesRoomsRouter = Router();

propertiesRoomsRouter.get(
  "/",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PropertiesRoomsController.getPropertiesByUser,
);

propertiesRoomsRouter.get(
  "/:id",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PropertiesRoomsController.getPropertyDetails,
);

propertiesRoomsRouter.post(
  "/",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  imageUploader().any(),
  PropertiesRoomsController.addProperty,
);


export default propertiesRoomsRouter;
