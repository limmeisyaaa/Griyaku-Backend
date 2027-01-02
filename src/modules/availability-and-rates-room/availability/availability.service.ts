import AppError from "../../../errors/app-error";
import AvailabilityRepository from "./availability.repository";
import type {
  CreateRoomUnavailabilityInput,
  UpdateRoomUnavailabilityInput,
} from "../../../validators/room-unavailability.validator";
import type { PaginationQuery } from "../../../validators/pagination.validator";
import { buildMeta } from "../../../utils/pagination";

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
  if (endDay <= startDay) {
    throw new AppError("End date must be after start date!", 400);
  }
};

const AvailabilityService = {
  async list(userId: string, roomId: string, query: PaginationQuery) {
    const { data, total } = await AvailabilityRepository.list(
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
    return AvailabilityRepository.getById(userId, roomId, id);
  },

  create(
    userId: string,
    roomId: string,
    input: CreateRoomUnavailabilityInput,
  ) {
    assertDateRange(input.startDate, input.endDate);
    return AvailabilityRepository.create(userId, roomId, input);
  },

  async update(
    userId: string,
    roomId: string,
    id: string,
    input: UpdateRoomUnavailabilityInput,
  ) {
    const existing = await AvailabilityRepository.getById(userId, roomId, id);
    const startDate = input.startDate ?? existing.startDate;
    const endDate = input.endDate ?? existing.endDate;
    assertDateRange(startDate, endDate);
    return AvailabilityRepository.update(id, input);
  },

  async delete(userId: string, roomId: string, id: string): Promise<void> {
    await AvailabilityRepository.getById(userId, roomId, id);
    await AvailabilityRepository.delete(id);
  },
};

export default AvailabilityService;
