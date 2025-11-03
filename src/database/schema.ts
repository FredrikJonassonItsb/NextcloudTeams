import { Pool } from 'pg';

export async function createTables(pool: Pool): Promise<void> {
    // Users table - stores Teams user to Nextcloud account mappings
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            teams_user_id VARCHAR(255) UNIQUE NOT NULL,
            teams_tenant_id VARCHAR(255),
            nextcloud_server_url VARCHAR(500),
            nextcloud_user_id VARCHAR(255),
            access_token_encrypted TEXT,
            refresh_token_encrypted TEXT,
            token_expires_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Conversations table - stores conversation references for proactive messaging
    await pool.query(`
        CREATE TABLE IF NOT EXISTS conversations (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            conversation_type VARCHAR(50) NOT NULL, -- 'personal', 'channel', 'groupChat'
            conversation_id VARCHAR(255) NOT NULL,
            channel_id VARCHAR(255),
            service_url TEXT,
            conversation_reference JSONB NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(conversation_id, user_id)
        )
    `);

    // Channel configurations - for channel-specific settings
    await pool.query(`
        CREATE TABLE IF NOT EXISTS channel_configs (
            id SERIAL PRIMARY KEY,
            conversation_id VARCHAR(255) UNIQUE NOT NULL,
            channel_id VARCHAR(255) NOT NULL,
            team_id VARCHAR(255),
            nextcloud_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            notification_filters JSONB DEFAULT '{"files": true, "comments": true, "calendar": true, "other": true}',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // User preferences - notification filters per user
    await pool.query(`
        CREATE TABLE IF NOT EXISTS user_preferences (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
            notification_filters JSONB DEFAULT '{"files": true, "comments": true, "calendar": true, "other": true}',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Sent notifications - to prevent duplicates
    await pool.query(`
        CREATE TABLE IF NOT EXISTS sent_notifications (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            nextcloud_activity_id VARCHAR(255),
            notification_type VARCHAR(100),
            sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, nextcloud_activity_id)
        )
    `);

    // Create indexes
    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_users_teams_user_id ON users(teams_user_id)
    `);
    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id)
    `);
    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_conversations_conversation_id ON conversations(conversation_id)
    `);
    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_sent_notifications_user_activity ON sent_notifications(user_id, nextcloud_activity_id)
    `);
}

