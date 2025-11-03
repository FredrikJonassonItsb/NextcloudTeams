import { database } from '../database/database';
import { ChannelConfig, NotificationFilters } from '../models/types';

export class ChannelConfigRepository {
    async findByConversationId(conversationId: string): Promise<ChannelConfig | null> {
        const result = await database.query(
            'SELECT * FROM channel_configs WHERE conversation_id = $1',
            [conversationId]
        );
        
        if (result.rows.length === 0) {
            return null;
        }

        return this.mapRowToConfig(result.rows[0]);
    }

    async upsert(configData: Partial<ChannelConfig>): Promise<ChannelConfig> {
        const result = await database.query(
            `INSERT INTO channel_configs (conversation_id, channel_id, team_id, nextcloud_user_id, notification_filters)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (conversation_id)
             DO UPDATE SET 
                 channel_id = EXCLUDED.channel_id,
                 team_id = EXCLUDED.team_id,
                 nextcloud_user_id = EXCLUDED.nextcloud_user_id,
                 notification_filters = EXCLUDED.notification_filters,
                 updated_at = CURRENT_TIMESTAMP
             RETURNING *`,
            [
                configData.conversationId,
                configData.channelId,
                configData.teamId || null,
                configData.nextcloudUserId,
                JSON.stringify(configData.notificationFilters || { files: true, comments: true, calendar: true, other: true }),
            ]
        );

        return this.mapRowToConfig(result.rows[0]);
    }

    private mapRowToConfig(row: any): ChannelConfig {
        return {
            id: row.id,
            conversationId: row.conversation_id,
            channelId: row.channel_id,
            teamId: row.team_id,
            nextcloudUserId: row.nextcloud_user_id,
            notificationFilters: typeof row.notification_filters === 'string'
                ? JSON.parse(row.notification_filters)
                : row.notification_filters,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    }
}

