import { Pool, PoolClient } from 'pg';
import { logger } from '../utils/logger';
import { createTables } from './schema';

class Database {
    private pool: Pool | null = null;

    async initialize(): Promise<void> {
        if (this.pool) {
            return;
        }

        try {
            this.pool = new Pool({
                connectionString: process.env.DATABASE_URL,
                ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
            });

            // Test connection
            await this.pool.query('SELECT NOW()');
            logger.info('Database connection established');

            // Create tables
            await createTables(this.pool);
            logger.info('Database tables created/verified');
        } catch (error) {
            logger.error(`Database initialization failed: ${error}`);
            throw error;
        }
    }

    async getClient(): Promise<PoolClient> {
        if (!this.pool) {
            await this.initialize();
        }
        return this.pool!.connect();
    }

    async query(text: string, params?: any[]): Promise<any> {
        if (!this.pool) {
            await this.initialize();
        }
        return this.pool!.query(text, params);
    }

    async close(): Promise<void> {
        if (this.pool) {
            await this.pool.end();
            this.pool = null;
            logger.info('Database connection closed');
        }
    }
}

export const database = new Database();

