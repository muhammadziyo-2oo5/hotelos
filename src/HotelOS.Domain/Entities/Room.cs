using HotelOS.Domain.Common;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Entities;

public class Room : AuditableEntity
{
    public string RoomNumber { get; set; } = string.Empty;

    public int Floor { get; set; }

    public Guid RoomTypeId { get; set; }

    public RoomStatus Status { get; set; } = RoomStatus.Available;

    public bool IsActive { get; set; } = true;

    public decimal PricePerNight { get; set; }

    public string? Description { get; set; }

    public int MaxOccupancy { get; set; }

    public bool HasElevatorAccess { get; set; }

    public DateTime? LastCleanedAt { get; set; }

    public DateTime? CleanedAt { get; set; }

    // Navigation properties
    public RoomTypeEntity RoomType { get; set; } = null!;

    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();

    public ICollection<MaintenanceRequest> MaintenanceRequests { get; set; } = new List<MaintenanceRequest>();

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}
