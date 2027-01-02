import { prisma } from "../../../libs/prisma.client";
import AppError from "../../../errors/app-error";
import type {
  CreateRoomUnavailabilityInput,
  UpdateRoomUnavailabilityInput,
} from "../../../validators/room-unavailability.validator";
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

  return room;
};

const findOwnedUnavailability = async (
  userId: string,
  id: string,
  roomId: string,
) => {
  const unavailability = await prisma.roomUnavailability.findFirst({
    where: {
      id,
      roomId,
      room: { property: { tenantId: userId } },
    },
  });

  if (!unavailability) {
    throw new AppError("Room unavailability not found!", 404);
  }

  return unavailability;
};

const AvailabilityRepository = {
  async list(userId: string, roomId: string, query: PaginationQuery) {
    await findOwnedRoom(userId, roomId);
    const where = { roomId };
    const [data, total] = await Promise.all([
      prisma.roomUnavailability.findMany({
        where,
        orderBy: [{ startDate: query.order }, { id: query.order }],
        ...toSkipTake(query.page, query.limit),
      }),
      prisma.roomUnavailability.count({ where }),
    ]);
    return { data, total };
  },

  async create(
    userId: string,
    roomId: string,
    input: CreateRoomUnavailabilityInput,
  ) {
    await findOwnedRoom(userId, roomId);
    return prisma.roomUnavailability.create({
      data: {
        roomId,
        ...input,
      },
    });
  },

  async getById(userId: string, roomId: string, id: string) {
    return findOwnedUnavailability(userId, id, roomId);
  },

  async update(
    id: string,
    input: UpdateRoomUnavailabilityInput,
  ) {
    return prisma.roomUnavailability.update({
      where: { id },
      data: input,
    });
  },

  async delete(id: string) {
    return prisma.roomUnavailability.delete({
      where: { id },
    });
  },
};

export default AvailabilityRepository;
