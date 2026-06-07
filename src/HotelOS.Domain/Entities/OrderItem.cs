using HotelOS.Domain.Common;

namespace HotelOS.Domain.Entities;

public class OrderItem : BaseEntity
{
    public Guid OrderId { get; set; }

    public string ItemName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int Quantity { get; set; }

    public decimal UnitPrice { get; set; }

    public decimal TotalPrice { get; set; }

    public string? Notes { get; set; }

    // Navigation properties
    public Order Order { get; set; } = null!;
}
