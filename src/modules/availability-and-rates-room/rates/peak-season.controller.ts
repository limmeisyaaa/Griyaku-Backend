import type { Request, Response } from "express";
import { z } from "zod";
import AppError from "../../../errors/app-error";
import {
  createPeakSeasonRateSchema,
  updatePeakSeasonRateSchema,
} from "../../../validators/peak-season-rate.validator";
import { paginationQuerySchema } from "../../../validators/pagination.validator";
import PeakSeasonService from "./peak-season.service";

const uuidSchema = z.uuid();

const PeakSeasonController = {
  async list(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    if (typeof roomId !== "string") {
      throw new AppError("Room ID is required!", 400);
    }

    const query = paginationQuerySchema.parse(req.query);
    const result = await PeakSeasonService.list(
      req.auth.id,
      uuidSchema.parse(roomId),
      query,
    );
    res.status(200).send({
      message: "Peak season rates retrieved successfully!",
      ...result,
    });
  },

  async create(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    if (typeof roomId !== "string") {
      throw new AppError("Room ID is required!", 400);
    }

    const input = createPeakSeasonRateSchema.parse(req.body);
    const data = await PeakSeasonService.create(
      req.auth.id,
      uuidSchema.parse(roomId),
      input,
    );
    res.status(201).send({
      message: "Peak season rate created successfully!",
      data,
    });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    const id = req.params.id;
    if (typeof roomId !== "string" || typeof id !== "string") {
      throw new AppError("Peak season rate ID is required!", 400);
    }

    const data = await PeakSeasonService.getById(
      req.auth.id,
      uuidSchema.parse(roomId),
      uuidSchema.parse(id),
    );
    res.status(200).send({
      message: "Peak season rate retrieved successfully!",
      data,
    });
  },

  async update(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    const id = req.params.id;
    if (typeof roomId !== "string" || typeof id !== "string") {
      throw new AppError("Peak season rate ID is required!", 400);
    }

    const input = updatePeakSeasonRateSchema.parse(req.body);
    const data = await PeakSeasonService.update(
      req.auth.id,
      uuidSchema.parse(roomId),
      uuidSchema.parse(id),
      input,
    );
    res.status(200).send({
      message: "Peak season rate updated successfully!",
      data,
    });
  },

  async delete(req: Request, res: Response): Promise<void> {
    const roomId = req.params.roomId;
    const id = req.params.id;
    if (typeof roomId !== "string" || typeof id !== "string") {
      throw new AppError("Peak season rate ID is required!", 400);
    }

    await PeakSeasonService.delete(
      req.auth.id,
      uuidSchema.parse(roomId),
      uuidSchema.parse(id),
    );
    res.status(200).send({
      message: "Peak season rate deleted successfully!",
    });
  },
};

export default PeakSeasonController;