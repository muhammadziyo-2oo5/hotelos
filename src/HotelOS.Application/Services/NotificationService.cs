using HotelOS.Application.DTOs;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface INotificationPublisher
{
    Task PublishNotificationAsync(NotificationDto notification);
}

public interface INotificationService
{
    Task<NotificationDto> SendSystemNotificationAsync(string title, string message, NotificationType type, Guid? userId = null);
    Task<IEnumerable<NotificationDto>> GetUnreadNotificationsAsync(Guid userId);
    Task<IEnumerable<NotificationDto>> GetAllNotificationsAsync(Guid userId);
    Task<bool> MarkAsReadAsync(Guid id);
}

public class NotificationService : INotificationService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly INotificationPublisher _notificationPublisher;

    public NotificationService(IUnitOfWork unitOfWork, INotificationPublisher notificationPublisher)
    {
        _unitOfWork = unitOfWork;
        _notificationPublisher = notificationPublisher;
    }

    public async Task<NotificationDto> SendSystemNotificationAsync(string title, string message, NotificationType type, Guid? userId = null)
    {
        // If userId is null, we can broadcast to all administrators/managers or store it for a default user.
        // For simplicity, let's associate system notifications with the administrator user if no user is specified.
        Guid targetUserId = userId ?? Guid.Empty;
        
        if (targetUserId == Guid.Empty)
        {
            var adminUser = (await _unitOfWork.Users.GetByRoleAsync(UserRole.Administrator)).FirstOrDefault();
            if (adminUser != null)
            {
                targetUserId = adminUser.Id;
            }
        }

        var notification = new Notification
        {
            UserId = targetUserId,
            Title = title,
            Message = message,
            Type = type,
            IsRead = false
        };

        await _unitOfWork.Notifications.AddAsync(notification);
        await _unitOfWork.SaveChangesAsync();

        var dto = new NotificationDto(
            notification.Id,
            notification.UserId,
            notification.Title,
            notification.Message,
            notification.Type,
            notification.IsRead,
            notification.ReadAt,
            notification.CreatedAt
        );

        // Publish over SignalR via the publisher interface
        await _notificationPublisher.PublishNotificationAsync(dto);

        return dto;
    }

    public async Task<IEnumerable<NotificationDto>> GetUnreadNotificationsAsync(Guid userId)
    {
        var notifications = await _unitOfWork.Notifications.GetUnreadByUserAsync(userId);
        return notifications.Select(MapToDto);
    }

    public async Task<IEnumerable<NotificationDto>> GetAllNotificationsAsync(Guid userId)
    {
        var notifications = await _unitOfWork.Notifications.GetByUserAsync(userId);
        return notifications.Select(MapToDto);
    }

    public async Task<bool> MarkAsReadAsync(Guid id)
    {
        var notification = await _unitOfWork.Notifications.GetByIdAsync(id);
        if (notification == null) return false;

        notification.IsRead = true;
        notification.ReadAt = DateTime.UtcNow;

        _unitOfWork.Notifications.Update(notification);
        await _unitOfWork.SaveChangesAsync();
        return true;
    }

    private static NotificationDto MapToDto(Notification n)
    {
        return new NotificationDto(
            n.Id,
            n.UserId,
            n.Title,
            n.Message,
            n.Type,
            n.IsRead,
            n.ReadAt,
            n.CreatedAt
        );
    }
}
