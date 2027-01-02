import AppError from "../../../errors/app-error";
import { prisma } from "../../../libs/prisma.client";
import type {
  CreatePeakSeasonRateInput,
  UpdatePeakSeasonRateInput,
} from "../../../validators/peak-season-rate.validator";
import type { PaginationQuery } from "../../../validators/pagination.validator";
import { toSkipTake } from "../../../utils/pagination";

const findOwnedRoom = async (userId: string, roomId: string) => {
  const room = await prisma.room.findFirst({
    where: {
      id: roomId,
      property: { tenantId: userId },
    },
    select: { id: true },
  });

  if (!room) {
    throw new AppError("Room not found!", 404);
  }
};

const findOwnedRate = async (userId: string, roomId: string, id: string) => {
  const rate = await prisma.peakSeasonRate.findFirst({
    where: {
      id,
      roomId,
      room: { property: { tenantId: userId } },
    },
  });

  if (!rate) {
    throw new AppError("Peak season rate not found!", 404);
  }

  return rate;
};

const PeakSeasonRepository = {
  async list(userId: string, roomId: string, query: PaginationQuery) {
    await findOwnedRoom(userId, roomId);
    const where = { roomId };
    const [data, total] = await Promise.all([
      prisma.peakSeasonRate.findMany({
        where,
        orderBy: [{ startDate: query.order }, { id: query.order }],
        ...toSkipTake(query.page, query.limit),
      }),
      prisma.peakSeasonRate.count({ where }),
    ]);
    return { data, total };
  },

  async create(
    userId: string,
    roomId: string,
    input: CreatePeakSeasonRateInput,
  ) {
    await findOwnedRoom(userId, roomId);
    return prisma.peakSeasonRate.create({
      data: {
        roomId,
        ...input,
      },
    });
  },

  getById(userId: string, roomId: string, id: string) {
    return findOwnedRate(userId, roomId, id);
  },

  async update(id: string, input: UpdatePeakSeasonRateInput) {
    return prisma.peakSeasonRate.update({
      where: { id },
      data: input,
    });
  },

  async delete(id: string) {
    return prisma.peakSeasonRate.delete({
      where: { id },
    });
  },
};

export default PeakSeasonRepository;
