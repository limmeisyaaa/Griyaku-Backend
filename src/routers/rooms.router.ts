import { UserRole } from "../generated/prisma";
import { roleGuard, verifyAccessToken } from "../middlewares/auth.middleware";
import { imageUploader } from "../middlewares/uploader.middleware";
import AvailabilityController from "../modules/availability-and-rates-room/availability/availability.controller";
import PeakSeasonController from "../modules/availability-and-rates-room/rates/peak-season.controller";
import RoomsController from "../modules/rooms/rooms.controller";
import { Router } from "express";

const roomsRouter = Router();

roomsRouter.get(
  "/:roomId/unavailabilities",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  AvailabilityController.list,
);

roomsRouter.post(
  "/:roomId/unavailabilities",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  AvailabilityController.create,
);

roomsRouter.get(
  "/:roomId/unavailabilities/:id",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  AvailabilityController.getById,
);

roomsRouter.patch(
  "/:roomId/unavailabilities/:id",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  AvailabilityController.update,
);

roomsRouter.delete(
  "/:roomId/unavailabilities/:id",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  AvailabilityController.delete,
);

roomsRouter.get(
  "/:roomId/peak-season-rates",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PeakSeasonController.list,
);

roomsRouter.post(
  "/:roomId/peak-season-rates",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PeakSeasonController.create,
);

roomsRouter.get(
  "/:roomId/peak-season-rates/:id",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PeakSeasonController.getById,
);

roomsRouter.patch(
  "/:roomId/peak-season-rates/:id",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PeakSeasonController.update,
);

roomsRouter.delete(
  "/:roomId/peak-season-rates/:id",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  PeakSeasonController.delete,
);

roomsRouter.post(
  "/add/:propertyId",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  imageUploader().any(),
  RoomsController.addRooms,
);

roomsRouter.patch(
  "/edit/:propertyId",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  imageUploader().any(),
  RoomsController.editRooms,
);

roomsRouter.delete(
  "/delete/:roomId",
  verifyAccessToken,
  roleGuard(UserRole.TENANT),
  RoomsController.deleteRooms,
);

export default roomsRouter;