import ExternalApi from './externalapi.js';
import logger from '../logger.js';
import type { PlexLibrary, PlexItem } from '../types/mediaserver.js';

export type { PlexLibrary, PlexItem } from '../types/mediaserver.js';

class PlexApi extends ExternalApi {
  constructor(serverUrl: string, token: string) {
    super({
      baseUrl: serverUrl,
      headers: {
        'X-Plex-Token': token,
        Accept: 'application/json',
      },
    });
  }

  public async testConnection(): Promise<boolean> {
    try {
      await this.get('/identity');
      return true;
    } catch (error) {
      logger.warn('Plex connection test failed', { error });
      return false;
    }
  }

  public async getLibraries(): Promise<PlexLibrary[]> {
    try {
      const result = await this.get<{
        MediaContainer: { Directory: PlexLibrary[] };
      }>('/library/sections');
      return result.MediaContainer?.Directory || [];
    } catch (error) {
      logger.error('Plex get libraries error', { error });
      return [];
    }
  }

  public async getLibraryItems(sectionKey: string): Promise<PlexItem[]> {
    try {
      const result = await this.get<{
        MediaContainer: { Metadata: PlexItem[] };
      }>(`/library/sections/${sectionKey}/all`);
      return result.MediaContainer?.Metadata || [];
    } catch (error) {
      logger.error('Plex get library items error', { error });
      return [];
    }
  }
}

export default PlexApi;
