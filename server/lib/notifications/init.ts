import notificationManager from './index.js';
import DiscordAgent from './agents/discord.js';
import WebhookAgent from './agents/webhook.js';
import emailAgent from './agents/email.js';
import logger from '../../logger.js';

export function initNotifications(): void {
  // Global agents (broadcast, filtered by notification type only)
  notificationManager.registerAgent(new DiscordAgent());
  notificationManager.registerAgent(new WebhookAgent());

  // Per-user agents (filtered by user permissions + preferences)
  notificationManager.registerUserAgent(emailAgent);

  logger.info('Notification agents registered');
}
