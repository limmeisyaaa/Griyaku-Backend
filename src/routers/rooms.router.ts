import { UserRole } from "../generated/prisma";
import { roleGuard, verifyAccessToken } from "../middlewares/auth.middleware";
import { imageUploader } from "../middlewares/uploader.middleware";
import RoomsController from "../modules/rooms/rooms.controller";
import { Router } from "express";

const roomsRouter = Router();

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