import AppError from "../../../errors/app-error";
import type {
  CreatePeakSeasonRateInput,
  UpdatePeakSeasonRateInput,
} from "../../../validators/peak-season-rate.validator";
import type { PaginationQuery } from "../../../validators/pagination.validator";
import { buildMeta } from "../../../utils/pagination";
import PeakSeasonRepository from "./peak-season.repository";

const assertDateRange = (startDate: Date, endDate: Date): void => {
  const startDay = Date.UTC(
    startDate.getUTCFullYear(),
    startDate.getUTCMonth(),
    startDate.getUTCDate(),
  );
  const endDay = Date.UTC(
    endDate.getUTCFullYear(),
    endDate.getUTCMonth(),
    endDate.getUTCDate(),
  );
  if (endDay < startDay) {
    throw new AppError("End date must be on or after start date!", 400);
  }
};

const PeakSeasonService = {
  async list(userId: string, roomId: string, query: PaginationQuery) {
    const { data, total } = await PeakSeasonRepository.list(
      userId,
      roomId,
      query,
    );
    return {
      data,
      meta: buildMeta(query.page, query.limit, total),
    };
  },

  getById(userId: string, roomId: string, id: string) {
    return PeakSeasonRepository.getById(userId, roomId, id);
  },

  create(
    userId: string,
    roomId: string,
    input: CreatePeakSeasonRateInput,
  ) {
    assertDateRange(input.startDate, input.endDate);
    return PeakSeasonRepository.create(userId, roomId, input);
  },

  async update(
    userId: string,
    roomId: string,
    id: string,
    input: UpdatePeakSeasonRateInput,
  ) {
    const existing = await PeakSeasonRepository.getById(userId, roomId, id);
    const startDate = input.startDate ?? existing.startDate;
    const endDate = input.endDate ?? existing.endDate;
    assertDateRange(startDate, endDate);
    return PeakSeasonRepository.update(id, input);
  },

  async delete(userId: string, roomId: string, id: string): Promise<void> {
    await PeakSeasonRepository.getById(userId, roomId, id);
    await PeakSeasonRepository.delete(id);
  },
};

export default PeakSeasonService;
