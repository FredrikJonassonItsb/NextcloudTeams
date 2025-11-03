import { logger } from '../utils/logger';
import { UserRepository } from '../repositories/userRepository';
import { NotificationService } from '../services/notificationService';
import { NextcloudApiService } from './apiService';
import { NextcloudOAuthService } from './oauthService';
import { database } from '../database/database';

export class NextcloudPollingService {
    private userRepository: UserRepository;
    private notificationService: NotificationService;
    private apiService: NextcloudApiService;
    private oauthService: NextcloudOAuthService;
    private intervalId: NodeJS.Timeout | null = null;
    private lastActivityTimestamps: Map<number, number> = new Map();

    constructor() {
        this.userRepository = new UserRepository();
        this.notificationService = new NotificationService();
        this.apiService = new NextcloudApiService();
        this.oauthService = new NextcloudOAuthService();
    }

    async start(): Promise<void> {
        const intervalMinutes = parseInt(process.env.POLLING_INTERVAL_MINUTES || '5', 10);
        const intervalMs = intervalMinutes * 60 * 1000;

        logger.info(`Starting polling service with interval ${intervalMinutes} minutes`);

        // Initial poll
        await this.poll();

        // Schedule periodic polls
        this.intervalId = setInterval(async () => {
            await this.poll();
        }, intervalMs);
    }

    stop(): void {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            logger.info('Polling service stopped');
        }
    }

    private async poll(): Promise<void> {
        try {
            logger.info('Starting polling cycle');
            const users = await this.userRepository.getAllConnectedUsers();

            // Process users in parallel with concurrency limit
            const concurrency = 5;
            for (let i = 0; i < users.length; i += concurrency) {
                const batch = users.slice(i, i + concurrency);
                await Promise.all(batch.map(user => this.pollUser(user.id)));
            }

            logger.info(`Polling cycle completed for ${users.length} users`);
        } catch (error: any) {
            logger.error(`Polling cycle error: ${error.message}`);
        }
    }

    private async pollUser(userId: number): Promise<void> {
        try {
            const user = await this.userRepository.findById(userId);
            if (!user || !user.nextcloudServerUrl) {
                return;
            }

            // Check if token is expired
            let accessToken = await this.userRepository.getAccessToken(userId);
            if (!accessToken) {
                logger.warn(`No access token for user ${userId}`);
                return;
            }

            // Check token expiration
            if (user.tokenExpiresAt && user.tokenExpiresAt < new Date()) {
                logger.info(`Token expired for user ${userId}, attempting refresh`);
                accessToken = await this.refreshUserToken(userId);
                if (!accessToken) {
                    logger.warn(`Failed to refresh token for user ${userId}`);
                    return;
                }
            }

            // Get last activity timestamp
            const lastTimestamp = this.lastActivityTimestamps.get(userId) || 0;
            const since = lastTimestamp > 0 ? Math.floor(lastTimestamp / 1000) : undefined;

            // Fetch new activities
            const activities = await this.apiService.getActivities(
                user.nextcloudServerUrl,
                accessToken,
                since
            );

            // Process each new activity
            for (const activity of activities) {
                await this.notificationService.processActivity(user.nextcloudUserId!, activity);
                
                // Update last timestamp
                const activityTimestamp = activity.timestamp * 1000;
                const currentLast = this.lastActivityTimestamps.get(userId) || 0;
                if (activityTimestamp > currentLast) {
                    this.lastActivityTimestamps.set(userId, activityTimestamp);
                }
            }
        } catch (error: any) {
            if (error.message === 'UNAUTHORIZED') {
                logger.warn(`Unauthorized for user ${userId}, token may need refresh`);
                // Try to refresh token once
                try {
                    await this.refreshUserToken(userId);
                } catch (refreshError) {
                    logger.error(`Failed to refresh token for user ${userId}: ${refreshError}`);
                }
            } else {
                logger.error(`Error polling user ${userId}: ${error.message}`);
            }
        }
    }

    private async refreshUserToken(userId: number): Promise<string | null> {
        try {
            const user = await this.userRepository.findById(userId);
            if (!user || !user.nextcloudServerUrl) {
                return null;
            }

            const refreshToken = await this.userRepository.getRefreshToken(userId);
            if (!refreshToken) {
                return null;
            }

            const tokenResponse = await this.oauthService.refreshToken(
                user.nextcloudServerUrl,
                refreshToken
            );

            await this.userRepository.updateNextcloudConnection(
                userId,
                user.nextcloudServerUrl,
                user.nextcloudUserId!,
                tokenResponse.access_token,
                tokenResponse.refresh_token || null,
                tokenResponse.expires_in || 3600
            );

            return tokenResponse.access_token;
        } catch (error: any) {
            logger.error(`Token refresh failed for user ${userId}: ${error.message}`);
            return null;
        }
    }
}

