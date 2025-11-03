import * as restify from 'restify';
import { BotFrameworkAdapter } from 'botbuilder';
import * as dotenv from 'dotenv';
import { BotActivityHandler } from './bot/botActivityHandler';
import { logger } from './utils/logger';
import { database } from './database/database';
import { NextcloudWebhookHandler } from './nextcloud/webhookHandler';
import { NextcloudPollingService } from './nextcloud/pollingService';
import { OAuthCallbackHandler } from './oauth/oauthCallbackHandler';

// Load environment variables
dotenv.config();

// Create HTTP server
const server = restify.createServer();
server.use(restify.plugins.bodyParser());
server.use(restify.plugins.queryParser());

// Create adapter
const adapter = new BotFrameworkAdapter({
    appId: process.env.MICROSOFT_APP_ID,
    appPassword: process.env.MICROSOFT_APP_PASSWORD,
});

// Error handling
adapter.onTurnError = async (context, error) => {
    logger.error(`[onTurnError] unhandled error: ${error}`);
    
    // Send a trace activity
    await context.sendTraceActivity(
        'OnTurnError Trace',
        `${error}`,
        'https://www.botframework.com/schemas/error',
        'TurnError'
    );

    // Send a message to the user
    await context.sendActivity('Ett fel uppstod. Försök igen senare.');
};

// Create bot activity handler
const botActivityHandler = new BotActivityHandler();

// Listen for incoming requests
server.post('/api/messages', async (req, res) => {
    await adapter.processActivity(req, res, async (context) => {
        await botActivityHandler.run(context);
    });
});

// Nextcloud webhook endpoint
const webhookHandler = new NextcloudWebhookHandler();
server.post('/api/nextcloud/webhook', async (req, res) => {
    await webhookHandler.handleWebhook(req, res);
});

// OAuth callback endpoint
const oauthCallbackHandler = new OAuthCallbackHandler();
server.get('/api/oauth/callback', async (req, res) => {
    await oauthCallbackHandler.handleCallback(req, res);
});

// Health check endpoint
server.get('/api/health', async (req, res) => {
    res.send(200, { status: 'ok' });
});

// Initialize database and start server
async function startServer() {
    try {
        // Initialize database
        await database.initialize();
        logger.info('Database initialized');

        // Start polling service if enabled
        if (process.env.POLLING_ENABLED === 'true') {
            const pollingService = new NextcloudPollingService();
            await pollingService.start();
            logger.info('Polling service started');
        }

        // Start server
        const port = process.env.BOT_PORT || 3000;
        server.listen(port, () => {
            logger.info(`Server listening on port ${port}`);
        });
    } catch (error) {
        logger.error(`Failed to start server: ${error}`);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    logger.info('Shutting down server...');
    await database.close();
    process.exit(0);
});

// Start the server
startServer();

