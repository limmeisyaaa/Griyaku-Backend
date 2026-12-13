import { Prisma } from "../generated/prisma";

const catchRecordNotFound = async <T>(
  operation: Promise<T>,
): Promise<T | null> => {
  try {
    return await operation;
  } catch (error: unknown) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return null;
    }

    throw error;
  }
};

export default catchRecordNotFound;
