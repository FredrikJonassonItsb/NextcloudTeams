# Arkitektur

## Översikt

Nextcloud Teams Bot är en händelsedriven notifieringsbot som integrerar Nextcloud Aktiviteter med Microsoft Teams.

## Komponenter

### 1. Bot Framework Layer
- **BotActivityHandler**: Hanterar inkommande meddelanden från Teams
- **Adaptive Cards**: UI-komponenter för interaktion
- **Conversation Management**: Sparar konversationsreferenser för proaktiva meddelanden

### 2. Nextcloud Integration Layer
- **OAuthService**: Hanterar OAuth2-autentisering
- **ApiService**: Kommunikation med Nextcloud OCS API
- **WebhookHandler**: Tar emot webhooks från Nextcloud (valfritt)
- **PollingService**: Pollar Nextcloud för nya aktiviteter (fallback)

### 3. Data Layer
- **Repositories**: Data access layer för databasoperationer
- **Database**: PostgreSQL för persistent lagring
- **Encryption**: Kryptering av OAuth tokens

### 4. Notification Service
- **NotificationService**: Hanterar proaktiva meddelanden till Teams
- **Filtering**: Filtrerar notifieringar baserat på användarpreferenser
- **Deduplication**: Förhindrar duplicerade notifieringar

## Data Flow

### OAuth Flow
1. Användare skriver "koppla" i Teams
2. Bot visar OAuth-kort med inloggningslänk
3. Användare loggar in på Nextcloud
4. Nextcloud redirectar till `/api/oauth/callback` med auth code
5. Bot utbyter code mot access token
6. Token krypteras och sparas i databas

### Notification Flow (Webhook)
1. Händelse inträffar i Nextcloud
2. Nextcloud skickar webhook till `/api/nextcloud/webhook`
3. WebhookHandler verifierar signatur
4. NotificationService bearbetar aktiviteten
5. Filtrering baserat på användarpreferenser
6. Proaktivt meddelande skickas till Teams via Bot Framework

### Notification Flow (Polling)
1. PollingService körs varje X minut
2. Hämtar alla anslutna användare från databas
3. För varje användare:
   - Hämtar nya aktiviteter från Nextcloud API
   - Bearbetar nya aktiviteter (samma som webhook flow)
4. Uppdaterar senaste aktivitets-timestamp

## Databas Schema

### users
- Lagrar Teams-användare och Nextcloud-kopplingar
- Krypterade tokens

### conversations
- Konversationsreferenser för proaktiva meddelanden
- Stöd för både 1:1 och kanaler

### channel_configs
- Kanal-specifika inställningar
- Koppling mellan kanal och Nextcloud-användare

### user_preferences
- Användarpreferenser för notifieringsfiltrering
- Per användare

### sent_notifications
- Spårning av skickade notifieringar
- Förhindrar duplicering

## Säkerhet

### Token Management
- OAuth tokens krypteras med AES-256-GCM
- Encryption key lagras i Azure Key Vault (rekommenderat)
- Tokens refreshas automatiskt när de går ut

### Webhook Security
- HMAC-SHA256 signaturverifiering
- Secret lagras i miljövariabler
- HTTPS-anslutning krävs

### Data Privacy
- Minimal data lagras (endast metadata)
- Ingen filinnehåll eller känslig information
- GDPR-kompatibel (användare kan ta bort data)

## Skalbarhet

### Horizontal Scaling
- Stateless design (all state i databas)
- Flera instanser kan köras parallellt
- Load balancer kan distribera trafik

### Performance
- Asynkron bearbetning av webhooks
- Polling körs med concurrency limit
- Caching av användarpreferenser (kan implementeras)

## Felhantering

### Retry Logic
- Exponential backoff för API-fel
- Automatisk token refresh vid 401
- Dead letter queue för misslyckade notifieringar (kan implementeras)

### Error Notifications
- Användare notifieras vid autentiseringsfel
- Admin-loggning av kritiska fel
- Health check endpoint för monitoring

## Framtida Förbättringar

- [ ] Caching layer (Redis) för bättre prestanda
- [ ] Multi-tenant isolation (för AppSource)
- [ ] Batch processing för stora volymer
- [ ] Metrics och monitoring dashboard
- [ ] Webhook retry mechanism
- [ ] Rate limiting per användare

