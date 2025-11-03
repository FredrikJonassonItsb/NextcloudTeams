import { Request, Response } from 'restify';
import { logger } from '../utils/logger';
import { UserRepository } from '../repositories/userRepository';
import { NextcloudOAuthService } from '../nextcloud/oauthService';
import { NotificationService } from '../services/notificationService';

export class OAuthCallbackHandler {
    private userRepository: UserRepository;
    private oauthService: NextcloudOAuthService;
    private notificationService: NotificationService;

    constructor() {
        this.userRepository = new UserRepository();
        this.oauthService = new NextcloudOAuthService();
        this.notificationService = new NotificationService();
    }

    async handleCallback(req: Request, res: Response): Promise<void> {
        try {
            const code = req.query.code as string;
            const state = req.query.state as string; // Contains Teams user ID
            const error = req.query.error as string;

            if (error) {
                logger.error(`OAuth error: ${error}`);
                res.send(400, { error: 'OAuth authorization failed' });
                return;
            }

            if (!code || !state) {
                logger.error('Missing code or state in OAuth callback');
                res.send(400, { error: 'Missing required parameters' });
                return;
            }

            // Get user
            const user = await this.userRepository.findByTeamsUserId(state);
            if (!user) {
                logger.error(`User not found for Teams user ID: ${state}`);
                res.send(400, { error: 'User not found' });
                return;
            }

            if (!user.nextcloudServerUrl) {
                logger.error(`Nextcloud server URL not configured for user: ${state}`);
                res.send(400, { error: 'Nextcloud server not configured' });
                return;
            }

            // Exchange code for token
            const redirectUri = `${process.env.WEBHOOK_ENDPOINT_URL || 'https://your-bot-url.azurewebsites.net'}/api/oauth/callback`;
            const tokenResponse = await this.oauthService.exchangeCodeForToken(
                user.nextcloudServerUrl,
                code,
                redirectUri
            );

            // Get user info
            const userInfo = await this.oauthService.getUserInfo(
                user.nextcloudServerUrl,
                tokenResponse.access_token
            );

            // Update user connection
            await this.userRepository.updateNextcloudConnection(
                user.id,
                user.nextcloudServerUrl,
                userInfo.id,
                tokenResponse.access_token,
                tokenResponse.refresh_token || null,
                tokenResponse.expires_in || 3600
            );

            logger.info(`OAuth connection successful for user ${user.id} (Nextcloud: ${userInfo.id})`);

            // Send success message to user
            await this.sendSuccessMessage(user.teamsUserId);

            // Return success page
            res.send(200, `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Anslutning lyckades</title>
                    <meta charset="utf-8">
                    <style>
                        body {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            height: 100vh;
                            margin: 0;
                            background: #f5f5f5;
                        }
                        .container {
                            background: white;
                            padding: 2rem;
                            border-radius: 8px;
                            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                            text-align: center;
                        }
                        h1 {
                            color: #4CAF50;
                            margin-bottom: 1rem;
                        }
                        p {
                            color: #666;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>✅ Anslutning lyckades!</h1>
                        <p>Ditt Nextcloud-konto är nu kopplat. Du kan stänga detta fönster och återgå till Teams.</p>
                    </div>
                </body>
                </html>
            `);
        } catch (error: any) {
            logger.error(`OAuth callback error: ${error.message}`);
            res.send(500, `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Fel vid anslutning</title>
                    <meta charset="utf-8">
                    <style>
                        body {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            height: 100vh;
                            margin: 0;
                            background: #f5f5f5;
                        }
                        .container {
                            background: white;
                            padding: 2rem;
                            border-radius: 8px;
                            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                            text-align: center;
                        }
                        h1 {
                            color: #f44336;
                            margin-bottom: 1rem;
                        }
                        p {
                            color: #666;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>❌ Fel vid anslutning</h1>
                        <p>Ett fel uppstod vid anslutning till Nextcloud. Försök igen senare.</p>
                    </div>
                </body>
                </html>
            `);
        }
    }

    private async sendSuccessMessage(teamsUserId: string): Promise<void> {
        // This would send a proactive message to the user
        // For now, we'll just log it - the user will see the success page
        logger.info(`OAuth success for Teams user: ${teamsUserId}`);
        // TODO: Implement proactive message sending here if needed
    }
}

