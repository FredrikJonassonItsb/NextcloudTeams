# Deployment Guide

## Azure Bot Service Setup

1. **Skapa Azure Bot Resource**:
   - Gå till Azure Portal
   - Skapa ny "Web App Bot" eller "Bot Channels Registration"
   - Välj Node.js SDK v4
   - Spara Bot ID och App Password

2. **Konfigurera Bot Endpoint**:
   - I Azure Bot Service, gå till Configuration
   - Sätt Messaging endpoint till: `https://your-bot-url.azurewebsites.net/api/messages`
   - Aktivera Microsoft Teams channel

## Azure App Service Setup

1. **Deploya kod**:
   ```bash
   # Installera Azure CLI och login
   az login
   
   # Deploya till App Service
   az webapp deployment source config-zip \
     --resource-group YOUR_RESOURCE_GROUP \
     --name YOUR_APP_NAME \
     --src dist.zip
   ```

2. **Konfigurera miljövariabler**:
   - I Azure Portal, gå till App Service > Configuration > Application settings
   - Lägg till alla variabler från `.env.example`

3. **Konfigurera PostgreSQL**:
   - Skapa Azure Database for PostgreSQL
   - Uppdatera `DATABASE_URL` i App Service settings
   - Tabeller skapas automatiskt vid första start

## Nextcloud OAuth2 Setup

1. **I Nextcloud Admin**:
   - Gå till Settings > Security > OAuth 2.0 clients
   - Klicka "Add client"
   - Namn: "Teams Bot"
   - Redirect URI: `https://your-bot-url.azurewebsites.net/api/oauth/callback`
   - Kopiera Client ID och Client Secret

2. **Konfigurera i Azure**:
   - Lägg till `NEXTCLOUD_OAUTH_CLIENT_ID` och `NEXTCLOUD_OAUTH_CLIENT_SECRET` i App Service settings

## Webhook Setup (valfritt)

Om Nextcloud-instansen stöder webhooks:

1. **Installera Webhook Listeners-app** i Nextcloud (om tillgänglig)

2. **Registrera webhook via API**:
   ```bash
   curl -X POST "https://your-nextcloud.com/ocs/v2.php/apps/webhooklisteners/api/v1/webhooks" \
     -H "OCS-APIRequest: true" \
     -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "event": "activity.created",
       "url": "https://your-bot-url.azurewebsites.net/api/nextcloud/webhook",
       "secret": "YOUR_WEBHOOK_SECRET",
       "filter": {
         "user.uid": "specific-user-id"  # Omit för alla användare
       }
     }'
   ```

3. **Konfigurera webhook secret**:
   - Generera en säker slumpmässig sträng
   - Lägg till i App Service settings som `WEBHOOK_SECRET`

## Teams App Package

1. **Uppdatera manifest.json**:
   - Ersätt `YOUR-APP-ID-HERE` med ditt faktiska Bot App ID
   - Uppdatera `validDomains` med din bot-URL
   - Lägg till ikoner (outline.png och color.png)

2. **Skapa ZIP**:
   ```bash
   cd teams-app-manifest
   zip -r ../teams-app-manifest.zip .
   ```

3. **Ladda upp i Teams**:
   - Teams Admin Center > Manage apps > Upload custom app
   - Välj ZIP-filen

## Monitoring och Logging

1. **Application Insights**:
   - Aktivera Application Insights i App Service
   - Logs finns i Azure Portal > Application Insights

2. **Health Check**:
   - Boten exponerar `/api/health` endpoint
   - Använd för monitoring/alerting

## Troubleshooting

### Boten svarar inte
- Kontrollera att messaging endpoint är korrekt konfigurerad
- Verifiera att App ID och Password är korrekta
- Kontrollera logs i Application Insights

### OAuth fungerar inte
- Verifiera att redirect URI matchar exakt i Nextcloud
- Kontrollera att Client ID och Secret är korrekta
- Verifiera att Nextcloud-instansen är tillgänglig från internet

### Inga notifieringar
- Kontrollera att polling är aktiverat eller webhooks är konfigurerade
- Verifiera att användare har kopplat sina konton
- Kontrollera användarens filterinställningar

