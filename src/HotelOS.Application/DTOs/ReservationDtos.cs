using System.ComponentModel.DataAnnotations;
using HotelOS.Domain.Enums;

namespace HotelOS.Application.DTOs;

public record ReservationDto(
    Guid Id,
    Guid GuestId,
    string GuestFullName,
    Guid? RoomId,
    string? RoomNumber,
    DateTime CheckInDate,
    DateTime CheckOutDate,
    DateTime? ActualCheckIn,
    DateTime? ActualCheckOut,
    ReservationStatus Status,
    int NumberOfGuests,
    string? SpecialRequests,
    decimal TotalAmount,
    int? PreferredFloor,
    bool? PreferElevatorAccess,
    RoomType PreferredRoomType,
    string? CreatedBy,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record CreateReservationRequest(
    [Required] Guid GuestId,
    Guid? RoomId,
    [Required] DateTime CheckInDate,
    [Required] DateTime CheckOutDate,
    [Required] int NumberOfGuests,
    string? SpecialRequests,
    [Required] decimal TotalAmount,
    int? PreferredFloor,
    bool? PreferElevatorAccess,
    [Required] RoomType PreferredRoomType
);

public record UpdateReservationRequest(
    Guid? RoomId,
    [Required] DateTime CheckInDate,
    [Required] DateTime CheckOutDate,
    [Required] ReservationStatus Status,
    [Required] int NumberOfGuests,
    string? SpecialRequests,
    [Required] decimal TotalAmount,
    int? PreferredFloor,
    bool? PreferElevatorAccess,
    [Required] RoomType PreferredRoomType
);

public record CheckInRequest(
    Guid? RoomId // Optional if assigning room at check-in
);

public record CheckOutRequest();
