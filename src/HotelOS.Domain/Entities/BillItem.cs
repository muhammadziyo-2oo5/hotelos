using HotelOS.Domain.Common;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Entities;

public class BillItem : BaseEntity
{
    public Guid BillId { get; set; }

    public string Description { get; set; } = string.Empty;

    public BillItemType ItemType { get; set; }

    public int Quantity { get; set; }

    public decimal UnitPrice { get; set; }

    public decimal TotalPrice { get; set; }

    public DateTime ServiceDate { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public Bill Bill { get; set; } = null!;
}
