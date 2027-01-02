import type { Request, Response } from "express";
import { z } from "zod";
import AppError from "../../../errors/app-error";
import {
  createRoomUnavailabilitySchema,
  updateRoomUnavailabilitySchema,
} from "../../../validators/room-unavailability.validator";
import { paginationQuerySchema } from "../../../validators/pagination.validator";
import AvailabilityService from "./availability.service";

const uuidSchema = z.uuid();

const AvailabilityController = {
  async list(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    if (typeof roomId !== "string") {
      throw new AppError("Room ID is required!", 400);
    }

    const query = paginationQuerySchema.parse(req.query);
    const result = await AvailabilityService.list(
      req.auth.id,
      uuidSchema.parse(roomId),
      query,
    );
    res.status(200).send({
      message: "Room unavailabilities retrieved successfully!",
      ...result,
    });
  },

  async create(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    if (typeof roomId !== "string") {
      throw new AppError("Room ID is required!", 400);
    }

    const input = createRoomUnavailabilitySchema.parse(req.body);
    const data = await AvailabilityService.create(
      req.auth.id,
      uuidSchema.parse(roomId),
      input,
    );
    res.status(201).send({
      message: "Room unavailability created successfully!",
      data,
    });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    const id = req.params.id;
    if (typeof roomId !== "string" || typeof id !== "string") {
      throw new AppError("Room unavailability ID is required!", 400);
    }

    const data = await AvailabilityService.getById(
      req.auth.id,
      uuidSchema.parse(roomId),
      uuidSchema.parse(id),
    );
    res.status(200).send({
      message: "Room unavailability retrieved successfully!",
      data,
    });
  },

  async update(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    const id = req.params.id;
    if (typeof roomId !== "string" || typeof id !== "string") {
      throw new AppError("Room unavailability ID is required!", 400);
    }

    const input = updateRoomUnavailabilitySchema.parse(req.body);
    const data = await AvailabilityService.update(
      req.auth.id,
      uuidSchema.parse(roomId),
      uuidSchema.parse(id),
      input,
    );
    res.status(200).send({
      message: "Room unavailability updated successfully!",
      data,
    });
  },

  async delete(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    const id = req.params.id;
    if (typeof roomId !== "string" || typeof id !== "string") {
      throw new AppError("Room unavailability ID is required!", 400);
    }

    await AvailabilityService.delete(
      req.auth.id,
      uuidSchema.parse(roomId),
      uuidSchema.parse(id),
    );
    res.status(200).send({
      message: "Room unavailability deleted successfully!",
    });
  },
};

export default AvailabilityController;