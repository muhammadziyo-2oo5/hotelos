using HotelOS.Domain.Common;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Entities;

public class Reservation : AuditableEntity
{
    public Guid GuestId { get; set; }

    public Guid? RoomId { get; set; }

    public DateTime CheckInDate { get; set; }

    public DateTime CheckOutDate { get; set; }

    public DateTime? ActualCheckIn { get; set; }

    public DateTime? ActualCheckOut { get; set; }

    public ReservationStatus Status { get; set; } = ReservationStatus.Pending;

    public int NumberOfGuests { get; set; }

    public string? SpecialRequests { get; set; }

    public decimal TotalAmount { get; set; }

    public int? PreferredFloor { get; set; }

    public bool? PreferElevatorAccess { get; set; }

    public RoomType RoomType { get; set; }

    // Navigation properties
    public Guest Guest { get; set; } = null!;

    public Room? Room { get; set; }

    public Bill? Bill { get; set; }
}
