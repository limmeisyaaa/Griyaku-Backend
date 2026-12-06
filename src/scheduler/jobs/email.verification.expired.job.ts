import { EMAIL_VERIFICATION_DURATION_MS } from "../../config/env.config";
import { createScheduler } from "../runner";

export const emailVerificationExpiredJob = () => {
    createScheduler(parseInt(EMAIL_VERIFICATION_DURATION_MS), async () => {
        //Code Checking for email verification > 1 hour expired
        console.log("Running due email verification job.");
    })
};