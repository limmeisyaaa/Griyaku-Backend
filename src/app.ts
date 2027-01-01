import "dotenv/config";
import cors from "cors";
import express from "express";
import { APP_PORT, CLIENT_URL } from "./config/env.config";
import authRouter from "./routers/auth.router";
import profileRouter from "./routers/profile.router";
import appErrorHandler, { errorNormalizer } from "./errors/app-error.handler";
import cookieParser from "cookie-parser";
import cronRunner from "./scheduler/runner";
import orderRouter from "./routers/order.router";
import ProfileController from "./modules/profile/profile.controller";
import propertyCategoryRouter from "./routers/property-category.router";
import propertiesRoomsRouter from "./routers/properties-rooms.router";
import roomsRouter from "./routers/rooms.router";
import propertiesRouter from "./routers/properties.router";
import publicPropertyRouter from "./routers/public-property.router";

export const app = express();
// app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: [CLIENT_URL],
    credentials: true,
  }),
);
cronRunner(); // Call the cronRunner function to start the cron job

app.get("/api", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/api/email-change/verify", ProfileController.verifyEmailChange);

app.use("/api/auth", authRouter);
app.use("/api/orders", orderRouter);
app.use("/api/profile", profileRouter);
app.use("/api/property-categories", propertyCategoryRouter);
app.use("/api/properties-rooms", propertiesRoomsRouter);
app.use("/api/rooms", roomsRouter);
app.use("/api/properties", propertiesRouter);
app.use("/api/public", publicPropertyRouter);
app.use(errorNormalizer);
app.use(appErrorHandler);

// Start the server
app.listen(APP_PORT, () => {
  console.log(`Server is running on http://localhost:${APP_PORT}`);
});
