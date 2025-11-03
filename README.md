# Nextcloud Notifier för Microsoft Teams

En Microsoft Teams-bot som ger notifieringar om händelser i Nextcloud direkt i Teams.

## Funktioner

- ✅ OAuth2-autentisering mot Nextcloud
- ✅ Proaktiva notifieringar i Teams (1:1-chattar och kanaler)
- ✅ Filtrering av notifieringstyper (filer, kommentarer, kalender, övrigt)
- ✅ Stöd för både webhooks och polling
- ✅ Adaptive Cards för enkel interaktion
- ✅ Multi-tenant-stöd (förberedd för AppSource)

## Teknisk Stack

- **Backend**: Node.js med TypeScript
- **Bot Framework**: Microsoft Bot Framework SDK
- **Databas**: PostgreSQL
- **Integration**: Nextcloud OCS API och OAuth2

## Installation

### Förutsättningar

- Node.js 18 eller senare
- PostgreSQL-databas
- Microsoft Azure Bot Service-registrering
- Nextcloud-instans med OAuth2-appen aktiverad

### Konfiguration

1. Klona repot och installera dependencies:

```bash
npm install
```

2. Skapa en `.env`-fil baserat på `.env.example`:

```bash
cp .env.example .env
```

3. Konfigurera miljövariabler i `.env`:

- `MICROSOFT_APP_ID` och `MICROSOFT_APP_PASSWORD`: Hämta från Azure Bot Service
- `DATABASE_URL`: PostgreSQL-anslutningssträng
- `NEXTCLOUD_OAUTH_CLIENT_ID` och `NEXTCLOUD_OAUTH_CLIENT_SECRET`: Från Nextcloud OAuth2-app
- `WEBHOOK_SECRET`: En säker slumpmässig nyckel för webhook-signaturer
- `ENCRYPTION_KEY`: En 32-byte nyckel för att kryptera tokens

4. Bygg projektet:

```bash
npm run build
```

5. Starta servern:

```bash
npm start
```

För utveckling med auto-reload:

```bash
npm run dev
```

## Nextcloud-konfiguration

### OAuth2 Setup

1. I Nextcloud, gå till **Inställningar** > **Säkerhet** > **OAuth 2.0-klienter**

2. Skapa en ny OAuth2-klient:
   - **Namn**: Teams Bot
   - **Omdirigerings-URI**: `https://your-bot-url.azurewebsites.net/api/oauth/callback`

3. Kopiera **Klient-ID** och **Klienthemlighet** till `.env`

### Webhook Setup (valfritt)

För realtidsnotifieringar via webhooks:

1. Installera "Webhook Listeners"-appen i Nextcloud (om tillgänglig)

2. Registrera en webhook via OCS API:

```bash
curl -X POST "https://your-nextcloud.com/ocs/v2.php/apps/webhooklisteners/api/v1/webhooks" \
  -H "OCS-APIRequest: true" \
  -H "Authorization: Bearer YOUR-ADMIN-TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "event": "activity.created",
    "url": "https://your-bot-url.azurewebsites.net/api/nextcloud/webhook",
    "secret": "YOUR-WEBHOOK-SECRET"
  }'
```

Om webhooks inte är tillgängliga används polling automatiskt.

## Teams App Installation

### För intern distribution (tenant-specifik)

1. Uppdatera `teams-app-manifest/manifest.json` med ditt App ID

2. Skapa en ZIP-fil av manifestet och ikonerna

3. I Teams Admin Center:
   - Gå till **Teams-appar** > **Hantera appar**
   - Klicka **Ladda upp en egen app**
   - Välj ZIP-filen

### För AppSource-publicering

1. Följ [Microsofts valideringsriktlinjer](https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/deploy-and-publish/appsource/prepare/teams-store-validation-guidelines)

2. Uppdatera manifestet med:
   - Privacy Policy-URL
   - Terms of Use-URL
   - Support-URL

3. Skicka in för granskning via Partner Center

## Användning

### För användare

1. **Koppla konto**: Lägg till boten i en privat chat eller kanal och skriv "koppla"

2. **Konfigurera notifieringar**: Skriv "inställningar" för att välja händelsetyper

3. **Hantera koppling**: Använd "koppla bort" för att ta bort kopplingen

### Kommandon

- `koppla` - Koppla Nextcloud-konto
- `inställningar` - Ändra notifieringsinställningar
- `koppla bort` - Ta bort Nextcloud-kopplingen
- `hjälp` - Visa hjälptext

## Databasstruktur

Projektet använder PostgreSQL med följande tabeller:

- `users` - Teams-användare och Nextcloud-kopplingar
- `conversations` - Konversationsreferenser för proaktiva meddelanden
- `channel_configs` - Kanal-specifika inställningar
- `user_preferences` - Användarpreferenser för notifieringar
- `sent_notifications` - Spårning av skickade notifieringar (för att undvika dubletter)

## Säkerhet

- OAuth2-tokens krypteras med AES-256-GCM
- Webhook-signaturer verifieras med HMAC-SHA256
- All kommunikation sker över HTTPS
- Tokens lagras krypterade i databasen

## Felhantering

Boten hanterar automatiskt:

- Utgångna tokens (automatisk refresh)
- API-fel (retry med exponential backoff)
- Borttagna konversationer (rensar referenser)
- Duplicerade notifieringar (spårning via aktivitets-ID)

## Utveckling

### Projektstruktur

```
src/
├── bot/              # Bot Framework-hantering
├── cards/            # Adaptive Cards
├── database/         # Databas-logik och schema
├── models/           # TypeScript-typer
├── nextcloud/        # Nextcloud API-integration
├── oauth/            # OAuth-callback-hantering
├── repositories/     # Data access layer
├── services/         # Affärslogik
└── utils/            # Hjälpfunktioner
```

### Testning

```bash
npm test
```

## Licens

MIT

## Support

För support och frågor, kontakta din IT-administratör eller skapa ett issue i projektet.

