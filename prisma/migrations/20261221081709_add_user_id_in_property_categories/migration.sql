-- AlterTable
ALTER TABLE "property_categories" ADD COLUMN     "user_id" UUID;

-- AddForeignKey
ALTER TABLE "property_categories" ADD CONSTRAINT "property_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
