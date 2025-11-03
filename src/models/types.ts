export interface User {
    id: number;
    teamsUserId: string;
    teamsTenantId?: string;
    nextcloudServerUrl?: string;
    nextcloudUserId?: string;
    accessTokenEncrypted?: string;
    refreshTokenEncrypted?: string;
    tokenExpiresAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

export interface Conversation {
    id: number;
    userId: number;
    conversationType: 'personal' | 'channel' | 'groupChat';
    conversationId: string;
    channelId?: string;
    serviceUrl: string;
    conversationReference: any; // Bot Framework conversation reference
    createdAt: Date;
    updatedAt: Date;
}

export interface ChannelConfig {
    id: number;
    conversationId: string;
    channelId: string;
    teamId?: string;
    nextcloudUserId: number;
    notificationFilters: NotificationFilters;
    createdAt: Date;
    updatedAt: Date;
}

export interface UserPreferences {
    id: number;
    userId: number;
    notificationFilters: NotificationFilters;
    createdAt: Date;
    updatedAt: Date;
}

export interface NotificationFilters {
    files: boolean;
    comments: boolean;
    calendar: boolean;
    other: boolean;
}

export interface NextcloudActivity {
    activity_id: number;
    timestamp: number;
    type: string;
    user: string;
    subject: string;
    subject_rich: Array<[string, Record<string, any>]>;
    message: string;
    message_rich: Array<[string, Record<string, any>]>;
    icon: string;
    link: string;
    object_type: string;
    object_id: number;
}

export interface NextcloudWebhookPayload {
    event: string;
    user: {
        id: string;
    };
    timestamp: number;
    data: {
        activity_id?: number;
        type?: string;
        subject?: string;
        link?: string;
        [key: string]: any;
    };
}

export interface OAuthTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    refresh_token?: string;
}

