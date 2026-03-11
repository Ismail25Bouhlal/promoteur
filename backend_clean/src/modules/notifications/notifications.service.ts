import prisma from '../../config/database';

export class NotificationsService {
  /**
   * Get notifications for a user
   */
  static async findAll(userId: string, page = 1, limit = 20) {
    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where: { userId } }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return { notifications, total, unreadCount };
  }

  /**
   * Get unread count for a user
   */
  static async getUnreadCount(userId: string) {
    return prisma.notification.count({ where: { userId, isRead: false } });
  }

  /**
   * Mark a single notification as read
   */
  static async markAsRead(id: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
  }

  /**
   * Mark all notifications as read for a user
   */
  static async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  /**
   * Create a notification for a specific user
   */
  static async create(data: {
    tenantId?: string | null;
    userId: string;
    type: string;
    title: string;
    message: string;
    metadata?: string;
  }) {
    return prisma.notification.create({ data });
  }

  /**
   * Send notification to all users of a given role within a tenant.
   * Optionally exclude a specific user (the one who triggered the action).
   */
  static async notifyByRole(
    tenantId: string,
    roles: string[],
    excludeUserId: string,
    notification: { type: string; title: string; message: string; metadata?: string }
  ) {
    const users = await prisma.user.findMany({
      where: {
        tenantId,
        role: { in: roles },
        isActive: true,
        id: { not: excludeUserId },
      },
      select: { id: true },
    });

    if (users.length === 0) return;

    await prisma.notification.createMany({
      data: users.map((u) => ({
        tenantId,
        userId: u.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        metadata: notification.metadata,
      })),
    });
  }

  /**
   * Send notification to all admin users in a tenant (TENANT_ADMIN).
   */
  static async notifyAdmins(
    tenantId: string,
    excludeUserId: string,
    notification: { type: string; title: string; message: string; metadata?: string }
  ) {
    return this.notifyByRole(tenantId, ['TENANT_ADMIN'], excludeUserId, notification);
  }

  /**
   * Send notification to finance users in a tenant.
   */
  static async notifyFinance(
    tenantId: string,
    excludeUserId: string,
    notification: { type: string; title: string; message: string; metadata?: string }
  ) {
    return this.notifyByRole(tenantId, ['FINANCE', 'TENANT_ADMIN'], excludeUserId, notification);
  }

  /**
   * Send notification to commercial users in a tenant.
   */
  static async notifyCommercials(
    tenantId: string,
    excludeUserId: string,
    notification: { type: string; title: string; message: string; metadata?: string }
  ) {
    return this.notifyByRole(tenantId, ['COMMERCIAL', 'TENANT_ADMIN'], excludeUserId, notification);
  }

  /**
   * Send notification to all SUPER_ADMIN users (platform-level notifications).
   * These notifications have no tenantId since they are platform-wide.
   */
  static async notifySuperAdmins(
    notification: { type: string; title: string; message: string; metadata?: string }
  ) {
    const superAdmins = await prisma.user.findMany({
      where: {
        role: 'SUPER_ADMIN',
        isActive: true,
      },
      select: { id: true },
    });

    if (superAdmins.length === 0) return;

    await prisma.notification.createMany({
      data: superAdmins.map((u) => ({
        tenantId: null,
        userId: u.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        metadata: notification.metadata,
      })),
    });
  }
}
