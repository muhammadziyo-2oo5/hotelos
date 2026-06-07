using HotelOS.Domain.Common;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Entities;

public class MaintenanceRequest : AuditableEntity
{
    public Guid RoomId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public MaintenancePriority Priority { get; set; } = MaintenancePriority.Medium;

    public MaintenanceStatus Status { get; set; } = MaintenanceStatus.Open;

    public Guid? AssignedToId { get; set; }

    public DateTime? ResolvedAt { get; set; }

    public string? ResolutionNotes { get; set; }

    // Navigation properties
    public Room Room { get; set; } = null!;

    public User? AssignedTo { get; set; }
}
