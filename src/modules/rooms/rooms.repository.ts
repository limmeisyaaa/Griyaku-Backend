import { z } from "zod";
import { prisma } from "../../libs/prisma.client";
import type { AddRoomSchema } from "../../validators/add-property.validator";
import AppError from "../../errors/app-error";
import { editRoomSchema } from "../../validators/edit-property.validator";

const findDeletableRoom = async (userId: string, roomId: string) => {
  const room = await prisma.room.findFirst({
    where: {
      id: roomId,
      property: { tenantId: userId },
    },
    select: {
      id: true,
      propertyId: true,
      _count: {
        select: { orders: true },
      },
    },
  });

  if (!room) {
    throw new AppError("Room not found!", 404);
  }

  if (room._count.orders > 0) {
    throw new AppError("Room cannot be deleted because it has orders!", 409);
  }

  return room;
};

const RoomsRepository = {
  async create(
    propertyId: string,
    input: AddRoomSchema,
    roomId: string,
    roomPictureUrls: string[],
  ) {
    const property = await prisma.property.findFirst({
      where: {
        id: propertyId,
      },
      select: { id: true },
    });

    if (!property) {
      throw new AppError("Property not found!", 404);
    }

    return prisma.room.create({
      data: {
        id: roomId,
        propertyId,
        ...input,
        pictures: {
          create: roomPictureUrls.map((pictureUrl) => ({ pictureUrl })),
        },
      },
      include: {
        pictures: true,
      },
    });
  },

  async edit(
    propertyId: string,
    input: z.infer<typeof editRoomSchema>,
    roomPictureUrls: string[],
  ) {
    const { id, pictureIdsToDelete, ...roomData } = input;
    const room = await prisma.room.findFirst({
      where: {
        id,
        propertyId,
      },
      include: {
        pictures: true,
      },
    });

    if (!room) {
      throw new AppError("Room not found!", 404);
    }

    const picturesToDelete = room.pictures.filter((picture) =>
      pictureIdsToDelete.includes(picture.id),
    );
    if (picturesToDelete.length !== pictureIdsToDelete.length) {
      throw new AppError(
        "One or more pictures do not belong to this room!",
        400,
      );
    }

    if (
      room.pictures.length -
        picturesToDelete.length +
        roomPictureUrls.length >
      5
    ) {
      throw new AppError("A room can have at most 5 pictures!", 400);
    }

    const updatedRoom = await prisma.$transaction(async (transaction) => {
      if (pictureIdsToDelete.length > 0) {
        await transaction.roomPicture.deleteMany({
          where: {
            roomId: id,
            id: { in: pictureIdsToDelete },
          },
        });
      }

      return transaction.room.update({
        where: { id },
        data: {
          ...roomData,
          pictures: {
            create: roomPictureUrls.map((pictureUrl) => ({ pictureUrl })),
          },
        },
        include: {
          pictures: true,
        },
      });
    });

    return {
      room: updatedRoom,
      deletedPictureUrls: picturesToDelete.map((picture) => picture.pictureUrl),
    };
  },

  getDeletableRoom(userId: string, roomId: string) {
    return findDeletableRoom(userId, roomId);
  },

  async delete(userId: string, roomId: string) {
    const room = await findDeletableRoom(userId, roomId);
    return prisma.room.delete({
      where: { id: room.id },
      select: {
        id: true,
        propertyId: true,
      },
    });
  },
};

export default RoomsRepository;
