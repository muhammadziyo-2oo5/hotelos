using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Interfaces;

public interface IOrderRepository : IRepository<Order>
{
    Task<IEnumerable<Order>> GetActiveOrdersAsync();

    Task<IEnumerable<Order>> GetOrdersByRoomAsync(Guid roomId);

    Task<IEnumerable<Order>> GetOrdersByStatusAsync(OrderStatus status);

    Task<Order?> GetOrderWithDetailsAsync(Guid orderId);

    Task<IEnumerable<Order>> GetOrdersByGuestAsync(Guid guestId);
}
