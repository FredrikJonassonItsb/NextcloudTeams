import axios, { AxiosInstance } from 'axios';
import { OAuthTokenResponse } from '../models/types';
import { logger } from '../utils/logger';

export class NextcloudOAuthService {
    private getClient(serverUrl: string): AxiosInstance {
        return axios.create({
            baseURL: serverUrl,
            timeout: 10000,
        });
    }

    async exchangeCodeForToken(
        serverUrl: string,
        code: string,
        redirectUri: string
    ): Promise<OAuthTokenResponse> {
        try {
            const clientId = process.env.NEXTCLOUD_OAUTH_CLIENT_ID || '';
            const clientSecret = process.env.NEXTCLOUD_OAUTH_CLIENT_SECRET || '';

            const client = this.getClient(serverUrl);
            const response = await client.post(
                '/apps/oauth2/api/v1/token',
                new URLSearchParams({
                    grant_type: 'authorization_code',
                    code,
                    redirect_uri: redirectUri,
                    client_id: clientId,
                    client_secret: clientSecret,
                }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                }
            );

            return response.data;
        } catch (error: any) {
            logger.error(`OAuth token exchange failed: ${error.message}`);
            throw new Error(`Failed to exchange OAuth code: ${error.message}`);
        }
    }

    async refreshToken(
        serverUrl: string,
        refreshToken: string
    ): Promise<OAuthTokenResponse> {
        try {
            const clientId = process.env.NEXTCLOUD_OAUTH_CLIENT_ID || '';
            const clientSecret = process.env.NEXTCLOUD_OAUTH_CLIENT_SECRET || '';

            const client = this.getClient(serverUrl);
            const response = await client.post(
                '/apps/oauth2/api/v1/token',
                new URLSearchParams({
                    grant_type: 'refresh_token',
                    refresh_token: refreshToken,
                    client_id: clientId,
                    client_secret: clientSecret,
                }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                }
            );

            return response.data;
        } catch (error: any) {
            logger.error(`OAuth token refresh failed: ${error.message}`);
            throw new Error(`Failed to refresh OAuth token: ${error.message}`);
        }
    }

    async getUserInfo(serverUrl: string, accessToken: string): Promise<any> {
        try {
            const client = this.getClient(serverUrl);
            const response = await client.get(
                '/ocs/v2.php/cloud/user',
                {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'OCS-APIRequest': 'true',
                    },
                }
            );

            return response.data.ocs.data;
        } catch (error: any) {
            logger.error(`Failed to get user info: ${error.message}`);
            throw new Error(`Failed to get user info: ${error.message}`);
        }
    }
}

