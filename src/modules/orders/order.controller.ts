import { Request, Response } from "express";
import {
  createOrderSchema,
  orderIdParamSchema,
  orderListQuerySchema,
} from "../../validators/order.validator";
import OrderService from "./order.service";
import AppError from "../../errors/app-error";
import { Order } from "../../generated/prisma";

const OrderController = {
  async create(req: Request, res: Response): Promise<void> {
    const input = createOrderSchema.parse(req.body);
    const order = await OrderService.createOrder(req.auth.id, input);

    res
      .status(201)
      .send({ message: "Order created successfully!", data: order });
  },
  async uploadProof(req: Request, res: Response): Promise<void> {
    const { id } = orderIdParamSchema.parse(req.params);
    if (!req.file) throw new AppError("No file found!", 400);

    const savePayment: Order = await OrderService.submitPaymentProof(
      id,
      req.auth.id,
      req.file,
    );
    res.status(200).send({
      message: "Payment proof uploaded!",
      data: savePayment,
    });
  },
  async getOrderList(req: Request, res: Response): Promise<void> {
    const { id } = req.auth;
    const query = orderListQuerySchema.parse(req.query);
    const getOrderList = await OrderService.getOrderList(id, query);
    res.status(200).send({
      message: "Request successfull!",
      ...getOrderList,
    });
  },
  async getOrderDetails(req: Request, res: Response): Promise<void> {
    const { id } = orderIdParamSchema.parse(req.params);
    const findOrderDetails = await OrderService.getOwnedOrder(id, req.auth.id);
    res.status(200).send({
      message: "Request successfull!",
      data: findOrderDetails,
    });
  },
  async cancelMyOrder(req: Request, res: Response): Promise<void> {
    const { id } = orderIdParamSchema.parse(req.params);
    const cancelMyOrder = await OrderService.cancelMyOrder(id, req.auth.id);
    res.status(200).send({
      message: "Order was cancelled!",
      data: cancelMyOrder,
    });
  },
  async getRoomSummary(req: Request, res: Response): Promise<void> {
    const { id } = orderIdParamSchema.parse(req.params);
    const getRoom = await OrderService.getRoomSummary(id);
    res.status(200).send({
      message: "Request successfull!",
      data: getRoom,
    });
  },
  async getOrderQuote(req: Request, res: Response): Promise<void> {
    const input = createOrderSchema.parse(req.body);
    const getQuote = await OrderService.getOrderQuote(input);
    res.status(200).send({
      message: "Request successfull!",
      data: getQuote,
    });
  },
};

export default OrderController;
