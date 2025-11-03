import { database } from '../database/database';
import { User } from '../models/types';
import { encrypt, decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

export class UserRepository {
    async findByTeamsUserId(teamsUserId: string): Promise<User | null> {
        const result = await database.query(
            'SELECT * FROM users WHERE teams_user_id = $1',
            [teamsUserId]
        );
        
        if (result.rows.length === 0) {
            return null;
        }

        return this.mapRowToUser(result.rows[0]);
    }

    async findById(id: number): Promise<User | null> {
        const result = await database.query(
            'SELECT * FROM users WHERE id = $1',
            [id]
        );
        
        if (result.rows.length === 0) {
            return null;
        }

        return this.mapRowToUser(result.rows[0]);
    }

    async create(userData: Partial<User>): Promise<User> {
        const result = await database.query(
            `INSERT INTO users (teams_user_id, teams_tenant_id, nextcloud_server_url, nextcloud_user_id)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                userData.teamsUserId,
                userData.teamsTenantId || null,
                userData.nextcloudServerUrl || null,
                userData.nextcloudUserId || null,
            ]
        );

        return this.mapRowToUser(result.rows[0]);
    }

    async updateNextcloudConnection(
        userId: number,
        nextcloudServerUrl: string,
        nextcloudUserId: string,
        accessToken: string,
        refreshToken: string | null,
        expiresIn: number
    ): Promise<void> {
        const encryptedAccessToken = encrypt(accessToken);
        const encryptedRefreshToken = refreshToken ? encrypt(refreshToken) : null;
        const expiresAt = new Date(Date.now() + expiresIn * 1000);

        await database.query(
            `UPDATE users 
             SET nextcloud_server_url = $1,
                 nextcloud_user_id = $2,
                 access_token_encrypted = $3,
                 refresh_token_encrypted = $4,
                 token_expires_at = $5,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $6`,
            [nextcloudServerUrl, nextcloudUserId, encryptedAccessToken, encryptedRefreshToken, expiresAt, userId]
        );
    }

    async disconnectNextcloud(teamsUserId: string): Promise<void> {
        await database.query(
            `UPDATE users 
             SET nextcloud_server_url = NULL,
                 nextcloud_user_id = NULL,
                 access_token_encrypted = NULL,
                 refresh_token_encrypted = NULL,
                 token_expires_at = NULL,
                 updated_at = CURRENT_TIMESTAMP
             WHERE teams_user_id = $1`,
            [teamsUserId]
        );
    }

    async getAccessToken(userId: number): Promise<string | null> {
        const user = await this.findById(userId);
        if (!user || !user.accessTokenEncrypted) {
            return null;
        }

        try {
            return decrypt(user.accessTokenEncrypted);
        } catch (error) {
            logger.error(`Error decrypting token for user ${userId}: ${error}`);
            return null;
        }
    }

    async getRefreshToken(userId: number): Promise<string | null> {
        const user = await this.findById(userId);
        if (!user || !user.refreshTokenEncrypted) {
            return null;
        }

        try {
            return decrypt(user.refreshTokenEncrypted);
        } catch (error) {
            logger.error(`Error decrypting refresh token for user ${userId}: ${error}`);
            return null;
        }
    }

    async getAllConnectedUsers(): Promise<User[]> {
        const result = await database.query(
            'SELECT * FROM users WHERE nextcloud_server_url IS NOT NULL AND access_token_encrypted IS NOT NULL'
        );
        
        return result.rows.map((row: any) => this.mapRowToUser(row));
    }

    private mapRowToUser(row: any): User {
        return {
            id: row.id,
            teamsUserId: row.teams_user_id,
            teamsTenantId: row.teams_tenant_id,
            nextcloudServerUrl: row.nextcloud_server_url,
            nextcloudUserId: row.nextcloud_user_id,
            accessTokenEncrypted: row.access_token_encrypted,
            refreshTokenEncrypted: row.refresh_token_encrypted,
            tokenExpiresAt: row.token_expires_at,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    }
}

