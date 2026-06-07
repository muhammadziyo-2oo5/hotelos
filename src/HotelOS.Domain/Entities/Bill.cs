using HotelOS.Domain.Common;

namespace HotelOS.Domain.Entities;

public class Bill : AuditableEntity
{
    public Guid ReservationId { get; set; }

    public Guid GuestId { get; set; }

    public decimal TotalAmount { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal TaxAmount { get; set; }

    public decimal FinalAmount { get; set; }

    public bool IsPaid { get; set; }

    public string? Notes { get; set; }

    // Navigation properties
    public Reservation Reservation { get; set; } = null!;

    public Guest Guest { get; set; } = null!;

    public ICollection<BillItem> Items { get; set; } = new List<BillItem>();

    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}
