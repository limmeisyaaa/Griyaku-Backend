import { Router } from "express";
import { roleGuard, verifyAccessToken } from "../middlewares/auth.middleware";
import { UserRole } from "../generated/prisma";
import OrderController from "../modules/orders/order.controller";
import { imageUploader } from "../middlewares/uploader.middleware";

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

export default orderRouter;
