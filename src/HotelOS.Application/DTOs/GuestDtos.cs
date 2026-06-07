using System.ComponentModel.DataAnnotations;

namespace HotelOS.Application.DTOs;

public record GuestDto(
    Guid Id,
    string FirstName,
    string LastName,
    string Email,
    string Phone,
    string Address,
    string City,
    string Country,
    string IdNumber,
    string IdType,
    DateTime DateOfBirth,
    bool VipStatus,
    string? Notes,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record CreateGuestRequest(
    [Required] string FirstName,
    [Required] string LastName,
    [Required][EmailAddress] string Email,
    [Required] string Phone,
    [Required] string Address,
    [Required] string City,
    [Required] string Country,
    [Required] string IdNumber,
    [Required] string IdType,
    [Required] DateTime DateOfBirth,
    bool VipStatus,
    string? Notes
);

public record UpdateGuestRequest(
    [Required] string FirstName,
    [Required] string LastName,
    [Required][EmailAddress] string Email,
    [Required] string Phone,
    [Required] string Address,
    [Required] string City,
    [Required] string Country,
    [Required] string IdNumber,
    [Required] string IdType,
    [Required] DateTime DateOfBirth,
    bool VipStatus,
    string? Notes
);

public record GuestHistoryDto(
    Guid GuestId,
    string GuestFullName,
    int TotalReservations,
    decimal TotalSpent,
    List<ReservationHistoryItemDto> Reservations
);

public record ReservationHistoryItemDto(
    Guid ReservationId,
    string RoomNumber,
    DateTime CheckInDate,
    DateTime CheckOutDate,
    string Status,
    decimal TotalAmount
);
