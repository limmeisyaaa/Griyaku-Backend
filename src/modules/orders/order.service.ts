import { randomBytes } from "node:crypto";
import {
  DIRECTORY_CLOUDINARY,
  PAYMENT_DEADLINE_MS,
} from "../../config/env.config";
import AppError from "../../errors/app-error";
import {
  Order,
  OrderStatus,
  PriceChangeType,
  Prisma,
} from "../../generated/prisma";
import { prisma } from "../../libs/prisma.client";
import { buildMeta } from "../../utils/pagination";
import {
  CreateOrderInput,
  OrderListQuery,
} from "../../validators/order.validator";
import AuthRepository from "../auth/auth.repository";
import { getCloudinaryUrl } from "../cloudinary/cloudinary.service";
import OrderRepository from "./order.repository";

type TypePeakRates = Awaited<ReturnType<typeof OrderRepository.findPeakRates>>;
type TypeNightlyPrice = {
  date: Date;
  price: number;
  peak: {
    changeType: PriceChangeType;
    changeValue: number;
  } | null;
};

const OrderService = {
  buildOrderListWhere(
    userId: string,
    query: OrderListQuery,
  ): Prisma.OrderWhereInput {
    return {
      userId,
      status: query.status,
      orderNumber: { contains: query.orderNumber, mode: "insensitive" },
      checkInDate: { gte: query.startDate, lte: query.endDate },
    };
  },
  assertCanCancelOrder(order: Order) {
    if (
      order.status !== OrderStatus.PENDING_PAYMENT ||
      order.paymentProofUrl !== null
    )
      throw new AppError("Cannot cancel transaction!", 400);
  },
  async cancelMyOrder(orderId: string, userId: string): Promise<Order> {
    const getOwnedOrder = await OrderService.getOwnedOrder(orderId, userId);
    OrderService.assertCanCancelOrder(getOwnedOrder);
    return OrderRepository.cancelOrder(orderId);
  },
  async getOrderList(userId: string, query: OrderListQuery) {
    const where = OrderService.buildOrderListWhere(userId, query);
    const [data, total] = await Promise.all([
      OrderRepository.findManyByUser(where, query),
      OrderRepository.countByUser(where),
    ]);
    return { data, meta: buildMeta(query.page, query.limit, total) };
  },
  async getBookableRoom(input: CreateOrderInput) {
    const room = await OrderService.getRoomSummary(input.roomId);
    if (room.capacity < input.totalGuests)
      throw new AppError("Guests exceed capacity!", 400);
    return room;
  },
  async getRoomSummary(id: string) {
    const room = await OrderRepository.findRoomById(id);
    if (!room) throw new AppError("Room not found!", 404);
    return room;
  },
  async getOwnedOrder(orderId: string, userId: string): Promise<Order> {
    const findOrder = await OrderRepository.findById(orderId);
    if (!findOrder) throw new AppError("order id not found!", 404);
    if (findOrder.userId !== userId)
      throw new AppError("order for the user not found!", 404);
    return findOrder;
  },
  assertCanUploadProof(order: Order) {
    if (order.status !== OrderStatus.PENDING_PAYMENT)
      throw new AppError("Payment is not available!", 400);
    if (new Date().getTime() > order.paymentExpiredAt.getTime())
      throw new AppError("Payment has expired!", 400);
  },
  async submitPaymentProof(
    orderId: string,
    userId: string,
    file: Express.Multer.File,
  ): Promise<Order> {
    const getOrder = await OrderService.getOwnedOrder(orderId, userId);
    OrderService.assertCanUploadProof(getOrder);
    const pathCloud = `${DIRECTORY_CLOUDINARY}/payment_proofs/${getOrder.id}`;

    const secureUrl = await getCloudinaryUrl(file, pathCloud);
    return await OrderRepository.savePaymentProof(getOrder.id, secureUrl);
  },
  calculateTotal(
    basePrice: number,
    peakRates: TypePeakRates,
    input: CreateOrderInput,
  ) {
    let accumulator = 0;

    const newCheckIn = new Date(input.checkInDate);

    while (newCheckIn.getTime() < input.checkOutDate.getTime()) {
      const night = OrderService.getNightlyPrice(
        basePrice,
        peakRates,
        newCheckIn,
      );
      accumulator += night;
      newCheckIn.setUTCDate(newCheckIn.getUTCDate() + 1);
    }

    return accumulator;
  },
  async assertRoomAvailable(
    tx: Prisma.TransactionClient,
    input: CreateOrderInput,
  ) {
    const { colo, cbd } = await OrderRepository.checkCount(tx, input);
    if (colo > 0 || cbd > 0)
      throw new AppError("Room is not available on selected days!", 409);
  },
  async assertVerified(userId: string): Promise<void> {
    const check = await AuthRepository.findById(userId);
    if (!check?.isVerified)
      throw new AppError("Unverified User cannot place order!", 403);
  },
  getNightlyPrice(basePrice: number, peakRates: TypePeakRates, night: Date) {
    let nightPrice = basePrice;
    const findPeakRate = peakRates.find(
      (e) =>
        night.getTime() >= e.startDate.getTime() &&
        night.getTime() <= e.endDate.getTime(),
    );

    if (findPeakRate != undefined) {
      if (findPeakRate.changeType === PriceChangeType.NOMINAL)
        nightPrice += Number(findPeakRate.changeValue);
      else nightPrice += (basePrice * Number(findPeakRate.changeValue)) / 100;
    }

    return nightPrice;
  },
  generateOrderNumber(): string {
    const getDate = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    const randomizer = randomBytes(2).toString("hex").toUpperCase();
    const orderNumber = "GRY-" + getDate + "-" + randomizer;

    return orderNumber;
  },
  getPaymentDeadline(): Date {
    return new Date(Date.now() + PAYMENT_DEADLINE_MS);
  },
  insertOrder(input: CreateOrderInput, userId: string, totalPrice: number) {
    return prisma.$transaction(
      async (tx) => {
        await OrderService.assertRoomAvailable(tx, input);
        return OrderRepository.create(tx, {
          ...input,
          userId,
          totalPrice,
          orderNumber: OrderService.generateOrderNumber(),
          paymentExpiredAt: OrderService.getPaymentDeadline(),
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  },
  async createOrder(userId: string, input: CreateOrderInput): Promise<Order> {
    await OrderService.assertVerified(userId);
    const room = await OrderService.getBookableRoom(input);
    const peakRates = await OrderRepository.findPeakRates(input);
    const totalPrice = OrderService.calculateTotal(
      Number(room.basePrice),
      peakRates,
      input,
    );
    return OrderService.insertOrder(input, userId, totalPrice);
  },
  async getOrderQuote(input: CreateOrderInput) {
    const room = await OrderService.getBookableRoom(input);
    const peakRates = await OrderRepository.findPeakRates(input);
    const nights = OrderService.getNightlyBreakDown(
      Number(room.basePrice),
      peakRates,
      input,
    );
    const totalPrice = nights.reduce((acc, curr) => acc + curr.price, 0);
    return { room, nights, totalPrice };
  },
  findPeakRateForNight(
    peakRates: TypePeakRates,
    night: Date,
  ): TypePeakRates[number] | undefined {
    return peakRates.find(
      (e) =>
        night.getTime() >= e.startDate.getTime() &&
        night.getTime() <= e.endDate.getTime(),
    );
  },
  getNightlyBreakDown(
    basePrice: number,
    peakRates: TypePeakRates,
    input: CreateOrderInput,
  ): TypeNightlyPrice[] {
    const newCheckIn = new Date(input.checkInDate);
    const rates: TypeNightlyPrice[] = [];
    while (newCheckIn.getTime() < input.checkOutDate.getTime()) {
      const rate = OrderService.findPeakRateForNight(peakRates, newCheckIn);
      rates.push({
        date: new Date(newCheckIn),
        peak: rate
          ? {
              changeType: rate.changeType,
              changeValue: Number(rate.changeValue),
            }
          : null,
        price: OrderService.getNightlyPrice(basePrice, peakRates, newCheckIn),
      });
      newCheckIn.setUTCDate(newCheckIn.getUTCDate() + 1);
    }
    return rates;
  },
};

export default OrderService;
