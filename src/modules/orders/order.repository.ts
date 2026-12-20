import AppError from "../../errors/app-error";
import { Order, OrderStatus, Prisma } from "../../generated/prisma";
import { prisma } from "../../libs/prisma.client";
import { toSkipTake } from "../../utils/pagination";
import {
  CreateOrderInput,
  OrderListQuery,
} from "../../validators/order.validator";

const peakRatesSelect = {
  startDate: true,
  endDate: true,
  changeType: true,
  changeValue: true,
} as const;

const OrderRepository = {
  findRoomById: (id: string) => {
    return prisma.room.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        basePrice: true,
        capacity: true,
        propertyId: true,
        pictures: {
          select: {
            pictureUrl: true,
          },
          orderBy: {
            createdAt: "asc",
          },
          take: 1,
        },
        property: {
          select: {
            name: true,
            address: true,
            city: true,
          },
        },
      },
    });
  },
  findById: (id: string) => {
    return prisma.order.findUnique({
      where: {
        id,
      },
    });
  },
  findManyByUser: (where: Prisma.OrderWhereInput, query: OrderListQuery) => {
    return prisma.order.findMany({
      where,
      orderBy: { [query.sortBy]: query.order },
      ...toSkipTake(query.page, query.limit),
      include: {
        room: {
          select: {
            name: true,
            property: {
              select: {
                city: true,
                name: true
              },
            },
            pictures: {
              select: {
                pictureUrl: true,
              },
              orderBy: {
                createdAt: "asc",
              },
              take: 1,
            },
          },
        },
      },
    });
  },
  countByUser: (where: Prisma.OrderWhereInput) => {
    return prisma.order.count({ where });
  },
  findPeakRates: (input: CreateOrderInput) => {
    return prisma.peakSeasonRate.findMany({
      where: {
        roomId: input.roomId,
        startDate: {
          lt: input.checkOutDate,
        },
        endDate: {
          gte: input.checkInDate,
        },
      },
      orderBy: { createdAt: "desc" },
      select: peakRatesSelect,
    });
  },
  countOverlappingOrders(
    tx: Prisma.TransactionClient,
    roomId: string,
    checkIn: Date,
    checkOut: Date,
  ) {
    return tx.order.count({
      where: {
        roomId,
        status: { not: OrderStatus.CANCELLED },
        checkInDate: { lt: checkOut },
        checkOutDate: { gt: checkIn },
      },
    });
  },
  countBlockedDates(
    tx: Prisma.TransactionClient,
    roomId: string,
    checkIn: Date,
    checkOut: Date,
  ) {
    return tx.roomUnavailability.count({
      where: {
        roomId,
        startDate: { lt: checkOut },
        endDate: { gte: checkIn },
      },
    });
  },
  create(tx: Prisma.TransactionClient, data: Prisma.OrderUncheckedCreateInput) {
    return tx.order.create({ data });
  },
  async checkCount(tx: Prisma.TransactionClient, input: CreateOrderInput) {
    const colo = await OrderRepository.countOverlappingOrders(
      tx,
      input.roomId,
      input.checkInDate,
      input.checkOutDate,
    );
    const cbd = await OrderRepository.countBlockedDates(
      tx,
      input.roomId,
      input.checkInDate,
      input.checkOutDate,
    );
    return { colo, cbd };
  },
  async savePaymentProof(id: string, url: string): Promise<Order> {
    return prisma.order.update({
      where: { id },
      data: {
        paymentProofUrl: url,
        paymentProofUploadedAt: new Date(),
        status: OrderStatus.PENDING_CONFIRMATION,
      },
    });
  },
  cancelOrder(id: string) {
    return prisma.order.update({
      where: { id },
      data: { status: OrderStatus.CANCELLED },
    });
  },
  cancelExpiredOrder(now: Date): Promise<{ count: number }> {
    return prisma.order.updateMany({
      where: {
        status: OrderStatus.PENDING_PAYMENT,
        paymentProofUrl: null,
        paymentExpiredAt: {
          lt: now,
        },
      },
      data: {
        status: OrderStatus.CANCELLED,
      },
    });
  },
};

export default OrderRepository;
