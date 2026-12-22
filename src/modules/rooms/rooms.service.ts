
import { randomUUID } from "node:crypto";
import {
  deleteCloudinaryImagesByUrl,
  deleteRoomFolder,
  uploadRoomsPicture,
} from "../cloudinary/cloudinary.service";
import type { AddRoomSchema } from "../../validators/add-property.validator";
import { Room } from "../../generated/prisma";
import RoomsRepository from "./rooms.repository";
import { EditRoomSchema } from "../../validators/edit-property.validator";

const RoomsService = {
  async create(
    input: AddRoomSchema, 
    propertyId: string, 
    roomPictures: Map<number, Express.Multer.File[]>)
    : Promise<Room> {
    const roomId = randomUUID();
    const roomPictureUrls: string[] = [];

    for (const picture of roomPictures.get(0) ?? []) {
      roomPictureUrls.push(await uploadRoomsPicture(picture, propertyId, roomId));
    }

    return await RoomsRepository.create(
      propertyId,
      input,
      roomId,
      roomPictureUrls,
    );
  },

  async edit(
    propertyId: string,
    input: EditRoomSchema,
    roomPictures: Express.Multer.File[],
  ): Promise<Room> {
    const roomPictureUrls: string[] = [];

    for (const picture of roomPictures) {
      roomPictureUrls.push(await uploadRoomsPicture(picture, propertyId, input.id));
    }

    const { room, deletedPictureUrls } = await RoomsRepository.edit(
      propertyId,
      input,
      roomPictureUrls,
    );
    await deleteCloudinaryImagesByUrl(deletedPictureUrls);
    return room;
  },

  async delete(userId: string, roomId: string): Promise<void> {
    const room = await RoomsRepository.getDeletableRoom(userId, roomId);
    await deleteRoomFolder(room.propertyId, room.id);
    await RoomsRepository.delete(userId, roomId);
  },
};

export default RoomsService;
