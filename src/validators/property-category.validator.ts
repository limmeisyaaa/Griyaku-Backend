import {z} from "zod";

export const propertyCategorySchema = z.strictObject({
    categoryType: z.enum(["VILLA", "APARTMENT", "HOUSE"], 
    {
        error: "Category type must be either 'VILLA', 'APARTMENT', or 'HOUSE'!",
    }),
    name: z.string().max(100),
    description: z.string().max(255).optional()
});