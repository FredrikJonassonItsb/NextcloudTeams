export function createWelcomeCard(): any {
    return {
        type: 'AdaptiveCard',
        version: '1.4',
        body: [
            {
                type: 'TextBlock',
                size: 'Medium',
                weight: 'Bolder',
                text: 'Välkommen till Nextcloud Notifier!',
                wrap: true
            },
            {
                type: 'TextBlock',
                text: 'Denna bot hjälper dig att få notifieringar om händelser i Nextcloud direkt i Microsoft Teams.',
                wrap: true,
                spacing: 'Medium'
            },
            {
                type: 'TextBlock',
                text: 'För att komma igång behöver du koppla ditt Nextcloud-konto.',
                wrap: true,
                spacing: 'Small'
            }
        ],
        actions: [
            {
                type: 'Action.Submit',
                title: 'Koppla Nextcloud-konto',
                data: {
                    action: 'connect'
                }
            }
        ]
    };
}

