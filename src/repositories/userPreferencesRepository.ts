import { database } from '../database/database';
import { UserPreferences, NotificationFilters } from '../models/types';

export class UserPreferencesRepository {
    async findByUserId(userId: number): Promise<UserPreferences | null> {
        const result = await database.query(
            'SELECT * FROM user_preferences WHERE user_id = $1',
            [userId]
        );
        
        if (result.rows.length === 0) {
            return null;
        }

        return this.mapRowToPreferences(result.rows[0]);
    }

    async upsert(userId: number, filters: NotificationFilters): Promise<UserPreferences> {
        const result = await database.query(
            `INSERT INTO user_preferences (user_id, notification_filters)
             VALUES ($1, $2)
             ON CONFLICT (user_id)
             DO UPDATE SET 
                 notification_filters = EXCLUDED.notification_filters,
                 updated_at = CURRENT_TIMESTAMP
             RETURNING *`,
            [userId, JSON.stringify(filters)]
        );

        return this.mapRowToPreferences(result.rows[0]);
    }

    private mapRowToPreferences(row: any): UserPreferences {
        return {
            id: row.id,
            userId: row.user_id,
            notificationFilters: typeof row.notification_filters === 'string'
                ? JSON.parse(row.notification_filters)
                : row.notification_filters,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    }
}

