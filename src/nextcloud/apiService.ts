import axios, { AxiosInstance } from 'axios';
import { NextcloudActivity } from '../models/types';
import { logger } from '../utils/logger';

export class NextcloudApiService {
    private getClient(serverUrl: string, accessToken: string): AxiosInstance {
        return axios.create({
            baseURL: serverUrl,
            timeout: 30000,
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'OCS-APIRequest': 'true',
            },
        });
    }

    async getActivities(
        serverUrl: string,
        accessToken: string,
        since?: number,
        limit: number = 50
    ): Promise<NextcloudActivity[]> {
        try {
            const client = this.getClient(serverUrl, accessToken);
            const params: any = {
                format: 'json',
                limit,
            };

            if (since) {
                params.since = since;
            }

            const response = await client.get(
                '/ocs/v2.php/apps/activity/api/v2/activity',
                { params }
            );

            if (response.data?.ocs?.data) {
                return Array.isArray(response.data.ocs.data) 
                    ? response.data.ocs.data 
                    : [];
            }

            return [];
        } catch (error: any) {
            if (error.response?.status === 401) {
                throw new Error('UNAUTHORIZED');
            }
            logger.error(`Failed to get activities: ${error.message}`);
            throw new Error(`Failed to get activities: ${error.message}`);
        }
    }

    async getNotifications(
        serverUrl: string,
        accessToken: string
    ): Promise<any[]> {
        try {
            const client = this.getClient(serverUrl, accessToken);
            const response = await client.get(
                '/ocs/v2.php/apps/notifications/api/v1/notifications',
                {
                    params: {
                        format: 'json',
                    },
                }
            );

            if (response.data?.ocs?.data) {
                return Array.isArray(response.data.ocs.data) 
                    ? response.data.ocs.data 
                    : [];
            }

            return [];
        } catch (error: any) {
            if (error.response?.status === 401) {
                throw new Error('UNAUTHORIZED');
            }
            logger.error(`Failed to get notifications: ${error.message}`);
            throw new Error(`Failed to get notifications: ${error.message}`);
        }
    }

    getActivityType(activity: NextcloudActivity): string {
        // Map Nextcloud activity types to our categories
        const type = activity.type || '';
        
        if (type.includes('file') || type.includes('created') || type.includes('changed') || type.includes('deleted')) {
            return 'files';
        }
        
        if (type.includes('comment') || type.includes('mention')) {
            return 'comments';
        }
        
        if (type.includes('calendar') || type.includes('event')) {
            return 'calendar';
        }
        
        return 'other';
    }

    shouldSendNotification(
        activity: NextcloudActivity,
        filters: { files: boolean; comments: boolean; calendar: boolean; other: boolean }
    ): boolean {
        const activityType = this.getActivityType(activity);
        return filters[activityType as keyof typeof filters] === true;
    }
}

