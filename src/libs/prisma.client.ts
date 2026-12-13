
import { PrismaNeon } from '@prisma/adapter-neon'
import { DATABASE_URL, DIRECT_URL } from '../config/env.config'
import { PrismaClient } from '../generated/prisma'

const adapter = new PrismaNeon({
  connectionString: DIRECT_URL,
})

export const prisma = new PrismaClient({ 
  adapter,
  omit: {
    user: { passwordHash: true }, // Omit password field by default
  },
});