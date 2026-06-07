using HotelOS.Domain.Common;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Entities;

public class Order : AuditableEntity
{
    public Guid GuestId { get; set; }

    public Guid RoomId { get; set; }

    public string OrderNumber { get; set; } = string.Empty;

    public OrderStatus Status { get; set; } = OrderStatus.Received;

    public decimal TotalAmount { get; set; }

    public string? Notes { get; set; }

    public DateTime? DeliveredAt { get; set; }

    public Guid? AssignedToId { get; set; }

    // Navigation properties
    public Guest Guest { get; set; } = null!;

    public Room Room { get; set; } = null!;

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();

    public User? AssignedTo { get; set; }
}
