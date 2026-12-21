import { Router } from "express";
import { roleGuard, verifyAccessToken } from "../middlewares/auth.middleware";
import PropertyCategoryController from "../modules/property-category/property-category.controller";
import { UserRole } from "../generated/prisma";

const propertyCategoryRouter = Router();

// All routes below require an access token.
propertyCategoryRouter.post(
    "/add",
    verifyAccessToken,
    roleGuard(UserRole.TENANT),
    PropertyCategoryController.addCategory
);

propertyCategoryRouter.delete(
    "/:id",
    verifyAccessToken,
    roleGuard(UserRole.TENANT),
    PropertyCategoryController.deleteCategory
);

propertyCategoryRouter.get(
    "/user",
    verifyAccessToken,
    roleGuard(UserRole.TENANT),
    PropertyCategoryController.getCategoryByUser
);

propertyCategoryRouter.patch(
    "/:id",
    verifyAccessToken,
    roleGuard(UserRole.TENANT),
    PropertyCategoryController.editCategory
);

export default propertyCategoryRouter;