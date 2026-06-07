using System.ComponentModel.DataAnnotations;
using HotelOS.Domain.Enums;

namespace HotelOS.Application.DTOs;

public record RoomDto(
    Guid Id,
    string RoomNumber,
    int Floor,
    Guid RoomTypeId,
    string RoomTypeName,
    RoomStatus Status,
    bool IsActive,
    decimal PricePerNight,
    string? Description,
    int MaxOccupancy,
    bool HasElevatorAccess,
    DateTime? LastCleanedAt,
    DateTime? CleanedAt
);

public record CreateRoomRequest(
    [Required] string RoomNumber,
    [Required] int Floor,
    [Required] Guid RoomTypeId,
    [Required] decimal PricePerNight,
    string? Description,
    [Required] int MaxOccupancy,
    [Required] bool HasElevatorAccess
);

public record UpdateRoomRequest(
    [Required] string RoomNumber,
    [Required] int Floor,
    [Required] Guid RoomTypeId,
    [Required] decimal PricePerNight,
    string? Description,
    [Required] int MaxOccupancy,
    [Required] bool HasElevatorAccess,
    [Required] RoomStatus Status,
    [Required] bool IsActive
);

public record RoomTypeDto(
    Guid Id,
    string Name,
    string Description,
    decimal BasePrice,
    int MaxOccupancy,
    string Amenities
);

public record CreateRoomTypeRequest(
    [Required] string Name,
    [Required] string Description,
    [Required] decimal BasePrice,
    [Required] int MaxOccupancy,
    [Required] string Amenities
);

public record HousekeepingTaskDto(
    Guid RoomId,
    Guid Id,
    string RoomNumber,
    int Floor,
    RoomStatus Status,
    DateTime? LastCleanedAt
);
