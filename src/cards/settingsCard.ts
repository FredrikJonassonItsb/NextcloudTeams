import { NotificationFilters } from '../models/types';

export function createSettingsCard(filters: NotificationFilters, conversationType: string): any {
    return {
        type: 'AdaptiveCard',
        version: '1.4',
        body: [
            {
                type: 'TextBlock',
                size: 'Medium',
                weight: 'Bolder',
                text: conversationType === 'channel' ? 'Kanalinställningar' : 'Notifieringsinställningar',
                wrap: true
            },
            {
                type: 'TextBlock',
                text: 'Välj vilka typer av händelser du vill få notifieringar om:',
                wrap: true,
                spacing: 'Medium'
            },
            {
                type: 'Input.Toggle',
                id: 'files',
                label: 'Filer',
                value: filters.files,
                valueOn: true,
                valueOff: false
            },
            {
                type: 'Input.Toggle',
                id: 'comments',
                label: 'Kommentarer och omnämnanden',
                value: filters.comments,
                valueOn: true,
                valueOff: false
            },
            {
                type: 'Input.Toggle',
                id: 'calendar',
                label: 'Kalender och möten',
                value: filters.calendar,
                valueOn: true,
                valueOff: false
            },
            {
                type: 'Input.Toggle',
                id: 'other',
                label: 'Övriga aktiviteter',
                value: filters.other,
                valueOn: true,
                valueOff: false
            }
        ],
        actions: [
            {
                type: 'Action.Submit',
                title: 'Spara',
                data: {
                    action: 'saveSettings',
                    conversationType
                }
            },
            {
                type: 'Action.Submit',
                title: 'Avbryt',
                data: {
                    action: 'cancel'
                }
            }
        ]
    };
}

