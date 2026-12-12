import { ORDER_EXPIRY_CRON } from "../../config/env.config";
import OrderRepository from "../../modules/orders/order.repository";
import { createScheduler } from "../runner";

export const orderExpiryJob = (): void => {
  createScheduler(ORDER_EXPIRY_CRON, async () => {
    try {
      await OrderRepository.cancelExpiredOrder(new Date());
    } catch (error) {
      console.error(error);
    }
  });
};
