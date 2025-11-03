import { 
    ActivityHandler, 
    MessageFactory, 
    TurnContext,
    ConversationReference,
    CardFactory,
    Activity
} from 'botbuilder';
import { UserRepository } from '../repositories/userRepository';
import { ConversationRepository } from '../repositories/conversationRepository';
import { UserPreferencesRepository } from '../repositories/userPreferencesRepository';
import { ChannelConfigRepository } from '../repositories/channelConfigRepository';
import { NextcloudOAuthService } from '../nextcloud/oauthService';
import { createWelcomeCard } from '../cards/welcomeCard';
import { createSettingsCard } from '../cards/settingsCard';
import { createOAuthCard } from '../cards/oauthCard';
import { logger } from '../utils/logger';
import { database } from '../database/database';

export class BotActivityHandler extends ActivityHandler {
    private userRepository: UserRepository;
    private conversationRepository: ConversationRepository;
    private preferencesRepository: UserPreferencesRepository;
    private channelConfigRepository: ChannelConfigRepository;
    private oauthService: NextcloudOAuthService;

    constructor() {
        super();
        this.userRepository = new UserRepository();
        this.conversationRepository = new ConversationRepository();
        this.preferencesRepository = new UserPreferencesRepository();
        this.channelConfigRepository = new ChannelConfigRepository();
        this.oauthService = new NextcloudOAuthService();

        // Handle members added (when bot is added to conversation)
        this.onMembersAdded(async (context, next) => {
            const membersAdded = context.activity.membersAdded;
            if (membersAdded) {
                for (const member of membersAdded) {
                    if (member.id !== context.activity.recipient.id) {
                        await this.handleWelcome(context);
                    }
                }
            }
            await next();
        });

        // Handle messages
        this.onMessage(async (context, next) => {
            await this.handleMessage(context);
            await next();
        });
    }

    private async handleWelcome(context: TurnContext): Promise<void> {
        try {
            const userId = context.activity.from.id;
            const tenantId = context.activity.channelData?.tenant?.id;
            const conversationType = this.getConversationType(context);

            // Save conversation reference for proactive messaging
            await this.saveConversationReference(context, userId, tenantId, conversationType);

            // Check if user has connected Nextcloud
            const user = await this.userRepository.findByTeamsUserId(userId);
            
            if (!user || !user.nextcloudServerUrl) {
                // Show OAuth card
                const welcomeCard = createWelcomeCard();
                await context.sendActivity({ attachments: [CardFactory.adaptiveCard(welcomeCard)] });
            } else {
                // User is already connected
                await context.sendActivity(
                    `Välkommen tillbaka! Ditt Nextcloud-konto (${user.nextcloudUserId}) är redan kopplat. ` +
                    `Skriv "inställningar" för att ändra dina notifieringsinställningar.`
                );
            }
        } catch (error) {
            logger.error(`Error in handleWelcome: ${error}`);
            await context.sendActivity('Ett fel uppstod vid välkomsthantering. Försök igen.');
        }
    }

    private async handleMessage(context: TurnContext): Promise<void> {
        try {
            // Check for Adaptive Card submit actions
            if (context.activity.value) {
                await this.handleCardAction(context);
                return;
            }

            const text = (context.activity.text || '').toLowerCase().trim();
            const userId = context.activity.from.id;
            const conversationType = this.getConversationType(context);

            // Handle commands
            if (text === 'inställningar' || text === 'settings') {
                await this.handleSettings(context, userId, conversationType);
            } else if (text === 'koppla' || text === 'connect' || text === 'logga in') {
                await this.handleConnect(context, userId);
            } else if (text === 'koppla bort' || text === 'disconnect' || text === 'logga ut') {
                await this.handleDisconnect(context, userId);
            } else if (text === 'hjälp' || text === 'help') {
                await this.handleHelp(context);
            } else if (this.isNextcloudUrl(text)) {
                await this.handleNextcloudUrl(context, userId, text);
            } else {
                // Check if user is connected
                const user = await this.userRepository.findByTeamsUserId(userId);
                if (!user || !user.nextcloudServerUrl) {
                    await context.sendActivity(
                        'Du behöver koppla ditt Nextcloud-konto först. Använd kommandot "koppla" eller klicka på knappen i välkomstmeddelandet.'
                    );
                } else {
                    await context.sendActivity(
                        'Skriv "inställningar" för att ändra dina notifieringsinställningar, ' +
                        'eller "hjälp" för mer information.'
                    );
                }
            }
        } catch (error) {
            logger.error(`Error in handleMessage: ${error}`);
            await context.sendActivity('Ett fel uppstod. Försök igen.');
        }
    }

    private async handleCardAction(context: TurnContext): Promise<void> {
        try {
            const value = context.activity.value as any;
            const action = value.action;
            const userId = context.activity.from.id;
            const conversationType = this.getConversationType(context);

            if (action === 'connect') {
                await this.handleConnect(context, userId);
            } else if (action === 'saveSettings') {
                const filters = {
                    files: value.files === true || value.files === 'true',
                    comments: value.comments === true || value.comments === 'true',
                    calendar: value.calendar === true || value.calendar === 'true',
                    other: value.other === true || value.other === 'true',
                };

                if (conversationType === 'channel') {
                    const conversationId = context.activity.conversation.id;
                    const user = await this.userRepository.findByTeamsUserId(userId);
                    if (!user) {
                        await context.sendActivity('Du måste först koppla ditt Nextcloud-konto.');
                        return;
                    }

                    const channelId = context.activity.channelData?.channel?.id;
                    const teamId = context.activity.channelData?.team?.id;
                    
                    await this.channelConfigRepository.upsert({
                        conversationId,
                        channelId: channelId || conversationId,
                        teamId,
                        nextcloudUserId: user.id,
                        notificationFilters: filters,
                    });
                    await context.sendActivity('✅ Kanalinställningar har sparats.');
                } else {
                    const user = await this.userRepository.findByTeamsUserId(userId);
                    if (!user) {
                        await context.sendActivity('Du måste först koppla ditt Nextcloud-konto.');
                        return;
                    }

                    await this.preferencesRepository.upsert(user.id, filters);
                    await context.sendActivity('✅ Dina inställningar har sparats.');
                }
            } else if (action === 'cancel') {
                await context.sendActivity('Inställningar avbrutna.');
            }
        } catch (error) {
            logger.error(`Error in handleCardAction: ${error}`);
            await context.sendActivity('Ett fel uppstod vid hantering av inställningar. Försök igen.');
        }
    }

    private isNextcloudUrl(text: string): boolean {
        return text.startsWith('http://') || text.startsWith('https://');
    }

    private async handleNextcloudUrl(context: TurnContext, userId: string, url: string): Promise<void> {
        try {
            // Normalize URL
            const normalizedUrl = url.replace(/\/$/, '');
            
            // Get or create user
            let user = await this.userRepository.findByTeamsUserId(userId);
            if (!user) {
                user = await this.userRepository.create({
                    teamsUserId: userId,
                    teamsTenantId: context.activity.channelData?.tenant?.id,
                });
            }

            // Update user with Nextcloud server URL
            await database.query(
                'UPDATE users SET nextcloud_server_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [normalizedUrl, user.id]
            );

            // Show OAuth card
            const oauthCard = await createOAuthCard(normalizedUrl, userId);
            await context.sendActivity({ 
                attachments: [CardFactory.adaptiveCard(oauthCard)],
                text: `Nextcloud-server sparad: ${normalizedUrl}\n\nKlicka på knappen nedan för att logga in.`
            });
        } catch (error) {
            logger.error(`Error in handleNextcloudUrl: ${error}`);
            await context.sendActivity('Ett fel uppstod vid sparande av Nextcloud-URL. Försök igen.');
        }
    }

    private async handleConnect(context: TurnContext, userId: string): Promise<void> {
        try {
            // Check if user already has a Nextcloud server URL configured
            const user = await this.userRepository.findByTeamsUserId(userId);
            
            if (user && user.nextcloudServerUrl) {
                // User already connected, show OAuth card for re-authentication
                const oauthCard = await createOAuthCard(user.nextcloudServerUrl, userId);
                await context.sendActivity({ attachments: [CardFactory.adaptiveCard(oauthCard)] });
            } else {
                // First time connection - ask for Nextcloud server URL
                await context.sendActivity(
                    'För att koppla ditt Nextcloud-konto behöver jag veta din Nextcloud-serveradress. ' +
                    'Skriv din Nextcloud-URL (t.ex. https://nextcloud.example.com)'
                );
            }
        } catch (error) {
            logger.error(`Error in handleConnect: ${error}`);
            await context.sendActivity('Ett fel uppstod vid anslutning. Försök igen.');
        }
    }

    private async handleSettings(context: TurnContext, userId: string, conversationType: string): Promise<void> {
        try {
            const user = await this.userRepository.findByTeamsUserId(userId);
            if (!user) {
                await context.sendActivity('Du måste först koppla ditt Nextcloud-konto.');
                return;
            }

            let filters;
            if (conversationType === 'channel') {
                const conversationId = context.activity.conversation.id;
                const channelConfig = await this.channelConfigRepository.findByConversationId(conversationId);
                filters = channelConfig?.notificationFilters || { files: true, comments: true, calendar: true, other: true };
            } else {
                const preferences = await this.preferencesRepository.findByUserId(user.id);
                filters = preferences?.notificationFilters || { files: true, comments: true, calendar: true, other: true };
            }

            const settingsCard = createSettingsCard(filters, conversationType);
            await context.sendActivity({ attachments: [CardFactory.adaptiveCard(settingsCard)] });
        } catch (error) {
            logger.error(`Error in handleSettings: ${error}`);
            await context.sendActivity('Ett fel uppstod vid hämtning av inställningar. Försök igen.');
        }
    }

    private async handleDisconnect(context: TurnContext, userId: string): Promise<void> {
        try {
            await this.userRepository.disconnectNextcloud(userId);
            await context.sendActivity('✅ Ditt Nextcloud-konto har kopplats bort. Du kommer inte längre få notifieringar.');
        } catch (error) {
            logger.error(`Error in handleDisconnect: ${error}`);
            await context.sendActivity('Ett fel uppstod vid bortkoppling. Försök igen.');
        }
    }

    private async handleHelp(context: TurnContext): Promise<void> {
        const helpText = `
**Kommando:**
• **koppla** - Koppla ditt Nextcloud-konto
• **inställningar** - Ändra notifieringsinställningar
• **koppla bort** - Ta bort Nextcloud-kopplingen
• **hjälp** - Visa denna hjälptext

**Funktioner:**
• Få notifieringar om händelser i Nextcloud direkt i Teams
• Filtrera vilka typer av händelser du vill få
• Fungerar i både privata chattar och Teams-kanaler

För mer information, kontakta din IT-administratör.
        `;
        await context.sendActivity(MessageFactory.text(helpText));
    }


    private async saveConversationReference(
        context: TurnContext, 
        userId: string, 
        tenantId: string | undefined,
        conversationType: string
    ): Promise<void> {
        try {
            const conversationReference = TurnContext.getConversationReference(context.activity);
            const conversationId = context.activity.conversation.id;
            const channelId = context.activity.channelData?.channel?.id;
            const serviceUrl = context.activity.serviceUrl;

            // Get or create user
            let user = await this.userRepository.findByTeamsUserId(userId);
            if (!user) {
                user = await this.userRepository.create({
                    teamsUserId: userId,
                    teamsTenantId: tenantId,
                });
            }

            // Save conversation reference
            await this.conversationRepository.upsert({
                userId: user.id,
                conversationType: conversationType as 'personal' | 'channel' | 'groupChat',
                conversationId,
                channelId,
                serviceUrl,
                conversationReference,
            });
        } catch (error) {
            logger.error(`Error saving conversation reference: ${error}`);
        }
    }

    private getConversationType(context: TurnContext): string {
        const channelData = context.activity.channelData;
        if (channelData?.team?.id) {
            return 'channel';
        } else if (context.activity.conversation.conversationType === 'group') {
            return 'groupChat';
        }
        return 'personal';
    }
}

