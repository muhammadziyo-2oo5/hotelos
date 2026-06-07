using HotelOS.Domain.Entities;

namespace HotelOS.Domain.Interfaces;

public interface INotificationRepository : IRepository<Notification>
{
    Task<IEnumerable<Notification>> GetUnreadByUserAsync(Guid userId);

    Task<IEnumerable<Notification>> GetByUserAsync(Guid userId);

    Task MarkAsReadAsync(Guid notificationId);
}
