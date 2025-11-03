import { BotFrameworkAdapter, TurnContext, Activity } from 'botbuilder';
import { CardFactory } from 'botbuilder';
import { logger } from '../utils/logger';
import { UserRepository } from '../repositories/userRepository';
import { ConversationRepository } from '../repositories/conversationRepository';
import { UserPreferencesRepository } from '../repositories/userPreferencesRepository';
import { ChannelConfigRepository } from '../repositories/channelConfigRepository';
import { NextcloudApiService } from '../nextcloud/apiService';
import { createNotificationCard } from '../cards/notificationCard';
import { NextcloudActivity } from '../models/types';
import { database } from '../database/database';

export class NotificationService {
    private userRepository: UserRepository;
    private conversationRepository: ConversationRepository;
    private preferencesRepository: UserPreferencesRepository;
    private channelConfigRepository: ChannelConfigRepository;
    private apiService: NextcloudApiService;
    private adapter: BotFrameworkAdapter;

    constructor() {
        this.userRepository = new UserRepository();
        this.conversationRepository = new ConversationRepository();
        this.preferencesRepository = new UserPreferencesRepository();
        this.channelConfigRepository = new ChannelConfigRepository();
        this.apiService = new NextcloudApiService();
        this.adapter = new BotFrameworkAdapter({
            appId: process.env.MICROSOFT_APP_ID,
            appPassword: process.env.MICROSOFT_APP_PASSWORD,
        });
    }

    async processActivity(nextcloudUserId: string, activity: NextcloudActivity): Promise<void> {
        try {
            // Find user by Nextcloud user ID
            const result = await database.query(
                'SELECT * FROM users WHERE nextcloud_user_id = $1',
                [nextcloudUserId]
            );

            if (result.rows.length === 0) {
                logger.warn(`No user found for Nextcloud user ID: ${nextcloudUserId}`);
                return;
            }

            const userRow = result.rows[0];
            const userId = userRow.id;

            // Check if notification was already sent
            const alreadySent = await this.isNotificationSent(userId, activity.activity_id);
            if (alreadySent) {
                logger.debug(`Notification already sent for activity ${activity.activity_id}`);
                return;
            }

            // Get user preferences
            const preferences = await this.preferencesRepository.findByUserId(userId);
            const filters = preferences?.notificationFilters || {
                files: true,
                comments: true,
                calendar: true,
                other: true,
            };

            // Check if activity should be sent based on filters
            if (!this.apiService.shouldSendNotification(activity, filters)) {
                logger.debug(`Activity ${activity.activity_id} filtered out by user preferences`);
                return;
            }

            // Get all conversations for this user
            const conversations = await this.conversationRepository.findByUserId(userId);

            // Send notification to all conversations
            for (const conversation of conversations) {
                await this.sendNotification(conversation, activity, userRow.nextcloud_server_url);
            }

            // Mark as sent
            await this.markNotificationSent(userId, activity.activity_id, activity.type);
        } catch (error: any) {
            logger.error(`Error processing activity: ${error.message}`);
            throw error;
        }
    }

    async processActivityForChannel(
        channelId: string,
        activity: NextcloudActivity,
        nextcloudServerUrl: string
    ): Promise<void> {
        try {
            // Find channel configuration
            const channelConfig = await this.channelConfigRepository.findByConversationId(channelId);
            if (!channelConfig) {
                logger.warn(`No channel config found for channel: ${channelId}`);
                return;
            }

            // Check filters
            if (!this.apiService.shouldSendNotification(activity, channelConfig.notificationFilters)) {
                logger.debug(`Activity ${activity.activity_id} filtered out by channel preferences`);
                return;
            }

            // Get conversations for this channel
            const conversations = await this.conversationRepository.findByChannelId(channelConfig.channelId);

            // Send notification to all conversations in channel
            for (const conversation of conversations) {
                await this.sendNotification(conversation, activity, nextcloudServerUrl);
            }
        } catch (error: any) {
            logger.error(`Error processing activity for channel: ${error.message}`);
            throw error;
        }
    }

    private async sendNotification(
        conversation: any,
        activity: NextcloudActivity,
        nextcloudServerUrl: string
    ): Promise<void> {
        try {
            const conversationReference = conversation.conversationReference;

            // Create notification card
            const card = createNotificationCard(activity, nextcloudServerUrl);

            // Create activity
            const activityToSend: Partial<Activity> = {
                type: 'message',
                attachments: [CardFactory.adaptiveCard(card)],
            };

            // Send proactive message
            await this.adapter.continueConversation(
                conversationReference,
                async (context: TurnContext) => {
                    await context.sendActivity(activityToSend);
                }
            );

            logger.info(`Notification sent for activity ${activity.activity_id} to conversation ${conversation.conversationId}`);
        } catch (error: any) {
            // Handle specific errors
            if (error.code === 'Forbidden' || error.statusCode === 403) {
                logger.warn(`Forbidden when sending to conversation ${conversation.conversationId}, bot may have been removed`);
                // Optionally remove conversation reference
            } else {
                logger.error(`Error sending notification: ${error.message}`);
            }
        }
    }

    private async isNotificationSent(userId: number, activityId: number): Promise<boolean> {
        const result = await database.query(
            'SELECT 1 FROM sent_notifications WHERE user_id = $1 AND nextcloud_activity_id = $2',
            [userId, activityId.toString()]
        );
        return result.rows.length > 0;
    }

    private async markNotificationSent(
        userId: number,
        activityId: number,
        notificationType: string
    ): Promise<void> {
        await database.query(
            `INSERT INTO sent_notifications (user_id, nextcloud_activity_id, notification_type)
             VALUES ($1, $2, $3)
             ON CONFLICT (user_id, nextcloud_activity_id) DO NOTHING`,
            [userId, activityId.toString(), notificationType]
        );
    }
}

