export async function createOAuthCard(nextcloudServerUrl: string, userId: string): Promise<any> {
    // Construct OAuth URL
    const redirectUri = `${process.env.WEBHOOK_ENDPOINT_URL || 'https://your-bot-url.azurewebsites.net'}/api/oauth/callback`;
    const clientId = process.env.NEXTCLOUD_OAUTH_CLIENT_ID || '';
    const authUrl = `${nextcloudServerUrl}/apps/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${userId}`;

    return {
        type: 'AdaptiveCard',
        version: '1.4',
        body: [
            {
                type: 'TextBlock',
                size: 'Medium',
                weight: 'Bolder',
                text: 'Koppla ditt Nextcloud-konto',
                wrap: true
            },
            {
                type: 'TextBlock',
                text: 'För att få notifieringar från Nextcloud behöver du autentisera boten mot ditt konto.',
                wrap: true,
                spacing: 'Medium'
            },
            {
                type: 'TextBlock',
                text: `Server: ${nextcloudServerUrl}`,
                wrap: true,
                spacing: 'Small',
                isSubtle: true
            }
        ],
        actions: [
            {
                type: 'Action.OpenUrl',
                title: 'Logga in på Nextcloud',
                url: authUrl
            }
        ]
    };
}

