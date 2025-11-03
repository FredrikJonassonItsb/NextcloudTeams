import { NextcloudActivity } from '../models/types';

export function createNotificationCard(activity: NextcloudActivity, nextcloudServerUrl: string): any {
    const activityType = getActivityTypeLabel(activity.type);
    const link = activity.link 
        ? (activity.link.startsWith('http') ? activity.link : `${nextcloudServerUrl}${activity.link}`)
        : nextcloudServerUrl;

    return {
        type: 'AdaptiveCard',
        version: '1.4',
        body: [
            {
                type: 'ColumnSet',
                columns: [
                    {
                        type: 'Column',
                        width: 'auto',
                        items: [
                            {
                                type: 'Image',
                                url: activity.icon 
                                    ? (activity.icon.startsWith('http') ? activity.icon : `${nextcloudServerUrl}${activity.icon}`)
                                    : `${nextcloudServerUrl}/core/img/actions/info.svg`,
                                size: 'Small',
                                style: 'Person'
                            }
                        ]
                    },
                    {
                        type: 'Column',
                        width: 'stretch',
                        items: [
                            {
                                type: 'TextBlock',
                                text: activityType,
                                weight: 'Bolder',
                                wrap: true
                            },
                            {
                                type: 'TextBlock',
                                text: 'En händelse har inträffat i Nextcloud',
                                size: 'Small',
                                wrap: true,
                                spacing: 'None'
                            }
                        ]
                    }
                ]
            }
        ],
        actions: [
            {
                type: 'Action.OpenUrl',
                title: 'Öppna i Nextcloud',
                url: link
            }
        ]
    };
}

function getActivityTypeLabel(type: string): string {
    const typeMap: Record<string, string> = {
        'file_created': 'Ny fil skapad',
        'file_changed': 'Fil ändrad',
        'file_deleted': 'Fil raderad',
        'file_shared': 'Fil delad',
        'comment_created': 'Ny kommentar',
        'comment_mentioned': 'Du har blivit omnämnd',
        'calendar_event_created': 'Kalenderhändelse skapad',
        'calendar_event_updated': 'Kalenderhändelse uppdaterad',
    };

    return typeMap[type] || 'Ny aktivitet i Nextcloud';
}

