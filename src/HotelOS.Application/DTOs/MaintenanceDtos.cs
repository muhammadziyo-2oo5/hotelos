using System.ComponentModel.DataAnnotations;
using HotelOS.Domain.Enums;

namespace HotelOS.Application.DTOs;

public record MaintenanceRequestDto(
    Guid Id,
    Guid RoomId,
    string RoomNumber,
    string Title,
    string Description,
    MaintenancePriority Priority,
    MaintenanceStatus Status,
    Guid? AssignedToId,
    string? AssignedToName,
    DateTime? ResolvedAt,
    string? ResolutionNotes,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record CreateMaintenanceRequest(
    [Required] Guid RoomId,
    [Required] string Title,
    [Required] string Description,
    [Required] MaintenancePriority Priority
);

public record UpdateMaintenanceRequest(
    [Required] string Title,
    [Required] string Description,
    [Required] MaintenancePriority Priority,
    [Required] MaintenanceStatus Status,
    Guid? AssignedToId
);

public record ResolveMaintenanceRequest(
    [Required] string ResolutionNotes
);

public record AssignStaffRequest(
    Guid? UserId,
    Guid? StaffId
);
