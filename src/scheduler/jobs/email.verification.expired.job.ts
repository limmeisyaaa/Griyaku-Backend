import { DUE_EMAIL_VERIFICATION } from "../../config/env.config";
import { createScheduler } from "../runner";

export const emailVerificationExpiredJob = () => {
    createScheduler(DUE_EMAIL_VERIFICATION, async () => {
        //Code Checking for email verification > 1 hour expired
        console.log("Running due email verification job.");
    })
};