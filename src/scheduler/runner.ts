import cron, { TaskFn } from 'node-cron';
import { emailVerificationExpiredJob } from './jobs/email.verification.expired.job';
import { orderExpiryJob } from './jobs/order-expiry.job';

const cronRunner = () => {
    //Call the function to run the cron job
    // emailVerificationExpiredJob();
    orderExpiryJob();
}

export default cronRunner;

export const createScheduler = (expr: string, task: string | TaskFn) => {
    cron.schedule(expr, task);
}