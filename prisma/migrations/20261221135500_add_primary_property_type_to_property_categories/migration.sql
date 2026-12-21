CREATE TYPE "primary_property_type" AS ENUM ('VILLA', 'APARTMENT', 'HOUSE');

ALTER TABLE "property_categories"
ADD COLUMN "category_type" "primary_property_type" NOT NULL;
