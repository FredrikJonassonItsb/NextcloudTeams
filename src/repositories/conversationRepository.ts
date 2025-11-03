import { database } from '../database/database';
import { Conversation } from '../models/types';

export class ConversationRepository {
    async upsert(conversationData: Partial<Conversation>): Promise<Conversation> {
        const result = await database.query(
            `INSERT INTO conversations (user_id, conversation_type, conversation_id, channel_id, service_url, conversation_reference)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (conversation_id, user_id) 
             DO UPDATE SET 
                 conversation_type = EXCLUDED.conversation_type,
                 channel_id = EXCLUDED.channel_id,
                 service_url = EXCLUDED.service_url,
                 conversation_reference = EXCLUDED.conversation_reference,
                 updated_at = CURRENT_TIMESTAMP
             RETURNING *`,
            [
                conversationData.userId,
                conversationData.conversationType,
                conversationData.conversationId,
                conversationData.channelId || null,
                conversationData.serviceUrl,
                JSON.stringify(conversationData.conversationReference),
            ]
        );

        return this.mapRowToConversation(result.rows[0]);
    }

    async findByUserId(userId: number): Promise<Conversation[]> {
        const result = await database.query(
            'SELECT * FROM conversations WHERE user_id = $1',
            [userId]
        );
        
        return result.rows.map((row: any) => this.mapRowToConversation(row));
    }

    async findByConversationId(conversationId: string): Promise<Conversation | null> {
        const result = await database.query(
            'SELECT * FROM conversations WHERE conversation_id = $1',
            [conversationId]
        );
        
        if (result.rows.length === 0) {
            return null;
        }

        return this.mapRowToConversation(result.rows[0]);
    }

    async findByChannelId(channelId: string): Promise<Conversation[]> {
        const result = await database.query(
            'SELECT * FROM conversations WHERE channel_id = $1',
            [channelId]
        );
        
        return result.rows.map((row: any) => this.mapRowToConversation(row));
    }

    private mapRowToConversation(row: any): Conversation {
        return {
            id: row.id,
            userId: row.user_id,
            conversationType: row.conversation_type,
            conversationId: row.conversation_id,
            channelId: row.channel_id,
            serviceUrl: row.service_url,
            conversationReference: typeof row.conversation_reference === 'string' 
                ? JSON.parse(row.conversation_reference) 
                : row.conversation_reference,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    }
}

