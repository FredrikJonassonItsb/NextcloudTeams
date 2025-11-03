# Nextcloud Teams Bot - Replit Configuration

## Project Overview

This is a Microsoft Teams bot that provides Nextcloud notifications directly in Teams. The bot integrates with Nextcloud using OAuth2 authentication and can send proactive notifications to Teams users about events in their Nextcloud instance.

## Recent Changes (November 3, 2025)

- **Initial Replit Setup**: Imported from GitHub and configured for Replit environment
- **Port Configuration**: Changed default port from 3978 to 3000 (Replit compatible)
- **TypeScript Fixes**: Fixed type safety issues in bot handler and repositories
- **Database**: PostgreSQL database created and initialized automatically
- **Build Output**: TypeScript compiled to `dist/` directory

## Tech Stack

- **Runtime**: Node.js 20 with TypeScript
- **Web Server**: Restify (REST API framework)
- **Bot Framework**: Microsoft Bot Framework SDK v4
- **Database**: PostgreSQL (Replit managed)
- **Authentication**: OAuth2 for Nextcloud integration

## Project Structure

```
src/
├── bot/              # Bot Framework handlers and activity management
├── cards/            # Adaptive Cards for Teams UI
├── database/         # Database schema and connection management
├── models/           # TypeScript type definitions
├── nextcloud/        # Nextcloud API integration (OAuth, webhooks, polling)
├── oauth/            # OAuth callback handling
├── repositories/     # Data access layer for database operations
├── services/         # Business logic (notification service)
└── utils/            # Utilities (encryption, logging)
```

## Environment Configuration

### Required Secrets

The bot requires several environment variables to function. These should be configured in Replit Secrets:

1. **Microsoft Bot Framework**:
   - `MICROSOFT_APP_ID` - Your bot's App ID from Azure Bot Service
   - `MICROSOFT_APP_PASSWORD` - Your bot's password from Azure

2. **Nextcloud OAuth**:
   - `NEXTCLOUD_OAUTH_CLIENT_ID` - OAuth client ID from Nextcloud
   - `NEXTCLOUD_OAUTH_CLIENT_SECRET` - OAuth client secret from Nextcloud

3. **Security**:
   - `WEBHOOK_SECRET` - Random secret for webhook signature verification
   - `ENCRYPTION_KEY` - 32-byte key for encrypting OAuth tokens

4. **Optional**:
   - `BOT_PORT` - Server port (defaults to 3000)
   - `POLLING_ENABLED` - Enable polling mode (true/false)
   - `POLLING_INTERVAL_MINUTES` - Polling interval in minutes

### Database

PostgreSQL database is automatically configured via Replit. The `DATABASE_URL` environment variable is set automatically. Database tables are created automatically on first startup.

## Development

### Running the Bot

The bot runs automatically via the "Teams Bot" workflow configured in Replit. It uses:
```bash
npm run dev
```

This starts the TypeScript development server with hot reload.

### Building

To manually build the TypeScript code:
```bash
npm run build
```

### Testing

```bash
npm test
```

## Bot Endpoints

The bot exposes the following HTTP endpoints:

- `POST /api/messages` - Bot Framework messaging endpoint
- `POST /api/nextcloud/webhook` - Nextcloud webhook endpoint
- `GET /api/oauth/callback` - OAuth callback for Nextcloud authentication
- `GET /api/health` - Health check endpoint

## Deployment Notes

### Azure Bot Service Setup

1. Create a Bot Channel Registration in Azure
2. Enable Microsoft Teams channel
3. Set messaging endpoint to: `https://your-repl-url.repl.co/api/messages`
4. Copy App ID and Password to Replit Secrets

### Nextcloud Configuration

1. In Nextcloud: Settings > Security > OAuth 2.0 clients
2. Create new client with redirect URI: `https://your-repl-url.repl.co/api/oauth/callback`
3. Copy Client ID and Secret to Replit Secrets

### Teams App Manifest

The Teams app manifest is in `teams-app-manifest/manifest.json`. Update the bot ID and package it as a ZIP file to upload to Teams.

## Features

- ✅ OAuth2 authentication with Nextcloud
- ✅ Proactive notifications in Teams (1:1 chats and channels)
- ✅ Notification filtering (files, comments, calendar, other)
- ✅ Support for both webhooks and polling
- ✅ Adaptive Cards for rich interaction
- ✅ Multi-tenant support

## Database Schema

- `users` - Teams users and Nextcloud account mappings
- `conversations` - Conversation references for proactive messaging
- `channel_configs` - Channel-specific notification settings
- `user_preferences` - User notification preferences
- `sent_notifications` - Duplicate notification prevention

## Security

- OAuth tokens encrypted with AES-256-GCM
- Webhook signatures verified with HMAC-SHA256
- All communication over HTTPS
- Minimal data storage (metadata only)

## Bot Commands

Users can interact with the bot using these commands:

- `koppla` / `connect` - Connect Nextcloud account
- `inställningar` / `settings` - Change notification settings
- `koppla bort` / `disconnect` - Disconnect Nextcloud account
- `hjälp` / `help` - Show help information

## Architecture

The bot follows a layered architecture:

1. **Presentation Layer**: Bot handlers and Adaptive Cards
2. **Service Layer**: Business logic for notifications
3. **Data Access Layer**: Repositories for database operations
4. **Integration Layer**: Nextcloud API client and OAuth service

For detailed architecture information, see `ARCHITECTURE.md`.

## Troubleshooting

### Bot not responding
- Verify messaging endpoint is correctly configured in Azure
- Check workflow logs in Replit
- Ensure App ID and Password are correct

### Database connection issues
- Database is automatically configured by Replit
- Check that DATABASE_URL environment variable exists
- Review workflow logs for connection errors

### OAuth failures
- Verify redirect URI matches exactly in Nextcloud
- Check Client ID and Secret are correct
- Ensure Nextcloud instance is accessible from internet

## Support

For detailed deployment instructions, see `DEPLOYMENT.md`.
For architectural details, see `ARCHITECTURE.md`.
