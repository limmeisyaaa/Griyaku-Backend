import { Router } from "express";
import { UserRole } from "../generated/prisma";
import { roleGuard, verifyAccessToken } from "../middlewares/auth.middleware";
import { imageUploader } from "../middlewares/uploader.middleware";
import OrderController from "../modules/orders/order.controller";

const orderRouter = Router();

orderRouter.post(
  "/",
  verifyAccessToken,
  roleGuard(UserRole.USER),
  OrderController.create,
);

orderRouter.get(
  "/",
  verifyAccessToken,
  roleGuard(UserRole.USER),
  OrderController.getOrderList,
);

orderRouter.get(
  "/:id",
  verifyAccessToken,
  roleGuard(UserRole.USER),
  OrderController.getOrderDetails,
);

orderRouter.patch(
  "/:id/cancel",
  verifyAccessToken,
  roleGuard(UserRole.USER),
  OrderController.cancelMyOrder,
);

orderRouter.post(
  "/:id/payment-proof",
  verifyAccessToken,
  roleGuard(UserRole.USER),
  imageUploader(["image/jpeg", "image/png"], 1).single("paymentProof"),
  OrderController.uploadProof,
);

orderRouter.get(
  "/rooms/:id",
  verifyAccessToken,
  roleGuard(UserRole.USER),
  OrderController.getRoomSummary,
);

orderRouter.post(
  "/quote",
  verifyAccessToken,
  roleGuard(UserRole.USER),
  OrderController.getOrderQuote,
);

export default orderRouter;
