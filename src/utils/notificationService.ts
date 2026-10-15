import { GiftCard } from '../types';

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface ExpiringCardAlert {
  card: GiftCard;
  daysLeft: number;
  isUrgent: boolean; // <= 7 days
}

const NOTIFICATION_STORAGE_KEY = 'rupeevault_last_expiry_notification_check';

/**
 * Checks if the browser supports the Notifications API
 */
export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/**
 * Gets current notification permission state
 */
export function getNotificationPermission(): NotificationPermissionState {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission as NotificationPermissionState;
}

/**
 * Requests browser notification permission
 */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    return result as NotificationPermissionState;
  } catch (e) {
    console.error('Error requesting notification permission:', e);
    return 'denied';
  }
}

/**
 * Calculates days remaining until card expiry
 */
export function getDaysToExpiry(expiryDateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr);
  exp.setHours(0, 0, 0, 0);
  const diffTime = exp.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Identifies gift cards expiring within 30 days with remaining balance > 0
 */
export function findExpiringGiftCards(giftCards: GiftCard[]): ExpiringCardAlert[] {
  const results: ExpiringCardAlert[] = [];

  giftCards.forEach(card => {
    // Only alert for cards that still have a positive balance
    if (card.currentBalance > 0 && !card.isArchived) {
      const days = getDaysToExpiry(card.expiryDate);
      if (days >= 0 && days <= 30) {
        results.push({
          card,
          daysLeft: days,
          isUrgent: days <= 7
        });
      }
    }
  });

  // Sort by closest expiry first
  return results.sort((a, b) => a.daysLeft - b.daysLeft);
}

/**
 * Fires a native browser notification for expiring cards
 */
export function fireBrowserExpiryNotification(
  alerts: ExpiringCardAlert[],
  onNotificationClick?: () => void
): boolean {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  if (alerts.length === 0) return false;

  try {
    if (alerts.length === 1) {
      const item = alerts[0];
      const title = item.daysLeft === 0
        ? `⚠️ ${item.card.brand} Voucher Expires TODAY!`
        : `⚠️ ${item.card.brand} Voucher Expires in ${item.daysLeft} Day${item.daysLeft === 1 ? '' : 's'}!`;

      const body = `You have ₹${item.card.currentBalance.toLocaleString('en-IN')} unspent on ${item.card.brand} (${item.card.category}). Click to view voucher code & PIN before it lapses.`;

      const notification = new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: `giftcard-expiry-${item.card.id}`,
        requireInteraction: item.daysLeft <= 3,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
        if (onNotificationClick) onNotificationClick();
      };
    } else {
      const urgentCount = alerts.filter(a => a.isUrgent).length;
      const totalBalanceExpiring = alerts.reduce((sum, a) => sum + a.card.currentBalance, 0);

      const title = `⚠️ ${alerts.length} Gift Cards Expiring Soon!`;
      const body = `₹${totalBalanceExpiring.toLocaleString('en-IN')} at risk across ${alerts.map(a => a.card.brand).slice(0, 3).join(', ')}${alerts.length > 3 ? '...' : ''}. Click to view offline vault.`;

      const notification = new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: 'giftcards-expiry-batch',
        requireInteraction: urgentCount > 0,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
        if (onNotificationClick) onNotificationClick();
      };
    }

    return true;
  } catch (e) {
    console.error('Failed to trigger browser notification:', e);
    return false;
  }
}

/**
 * Triggers a test notification so the user can verify browser permissions and alert display
 */
export function sendTestBrowserNotification(onNotificationClick?: () => void): boolean {
  if (!isNotificationSupported()) {
    alert('Browser notifications are not supported on this browser/device.');
    return false;
  }

  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    const notification = new Notification('🔔 RupeeVault Alert: Notification System Active!', {
      body: 'Browser notifications are working! You will be alerted whenever a gift card is within 30 days of expiry.',
      icon: '/favicon.ico',
      tag: 'rupeevault-test'
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
      if (onNotificationClick) onNotificationClick();
    };

    return true;
  } catch (e) {
    console.error('Error firing test notification:', e);
    return false;
  }
}
