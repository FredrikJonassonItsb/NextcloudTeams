import { Request, Response } from 'restify';
import * as crypto from 'crypto';
import { logger } from '../utils/logger';
import { NotificationService } from '../services/notificationService';
import { NextcloudWebhookPayload } from '../models/types';

export class NextcloudWebhookHandler {
    private notificationService: NotificationService;

    constructor() {
        this.notificationService = new NotificationService();
    }

    async handleWebhook(req: Request, res: Response): Promise<void> {
        try {
            // Verify webhook signature
            const signature = req.headers['x-nextcloud-webhooks'] as string;
            const webhookSecret = process.env.WEBHOOK_SECRET;

            if (!webhookSecret) {
                logger.warn('WEBHOOK_SECRET not configured, skipping signature verification');
            } else if (!this.verifySignature(req.body, signature, webhookSecret)) {
                logger.warn('Invalid webhook signature');
                res.send(401, { error: 'Invalid signature' });
                return;
            }

            const payload: NextcloudWebhookPayload = req.body;

            // Process webhook
            await this.processWebhook(payload);

            res.send(200, { status: 'ok' });
        } catch (error: any) {
            logger.error(`Webhook handling error: ${error.message}`);
            res.send(500, { error: 'Internal server error' });
        }
    }

    private verifySignature(body: any, signature: string, secret: string): boolean {
        try {
            const bodyString = typeof body === 'string' ? body : JSON.stringify(body);
            const expectedSignature = crypto
                .createHmac('sha256', secret)
                .update(bodyString)
                .digest('hex');
            
            return crypto.timingSafeEqual(
                Buffer.from(signature),
                Buffer.from(expectedSignature)
            );
        } catch (error) {
            logger.error(`Signature verification error: ${error}`);
            return false;
        }
    }

    private async processWebhook(payload: NextcloudWebhookPayload): Promise<void> {
        try {
            const userId = payload.user?.id;
            if (!userId) {
                logger.warn('Webhook payload missing user ID');
                return;
            }

            // Convert webhook payload to activity format and send notification
            await this.notificationService.processActivity(
                userId,
                {
                    activity_id: payload.data.activity_id || Date.now(),
                    timestamp: payload.timestamp || Date.now() / 1000,
                    type: payload.data.type || payload.event || 'unknown',
                    user: userId,
                    subject: payload.data.subject || '',
                    subject_rich: [],
                    message: '',
                    message_rich: [],
                    icon: '',
                    link: payload.data.link || '',
                    object_type: payload.data.object_type || '',
                    object_id: payload.data.object_id || 0,
                }
            );
        } catch (error: any) {
            logger.error(`Error processing webhook: ${error.message}`);
            throw error;
        }
    }
}

