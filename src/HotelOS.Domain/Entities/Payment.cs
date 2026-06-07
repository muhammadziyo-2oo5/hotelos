using HotelOS.Domain.Common;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Entities;

public class Payment : BaseEntity
{
    public Guid BillId { get; set; }

    public decimal Amount { get; set; }

    public PaymentMethod PaymentMethod { get; set; }

    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;

    public string? TransactionReference { get; set; }

    public DateTime? PaidAt { get; set; }

    public string? Notes { get; set; }

    // Navigation properties
    public Bill Bill { get; set; } = null!;
}
