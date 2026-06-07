using System.ComponentModel.DataAnnotations;
using HotelOS.Domain.Enums;

namespace HotelOS.Application.DTOs;

public record BillDto(
    Guid Id,
    Guid ReservationId,
    Guid GuestId,
    string GuestFullName,
    decimal TotalAmount,
    decimal DiscountAmount,
    decimal TaxAmount,
    decimal FinalAmount,
    bool IsPaid,
    string? Notes,
    List<BillItemDto> Items,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record BillItemDto(
    Guid Id,
    Guid BillId,
    string Description,
    BillItemType ItemType,
    int Quantity,
    decimal UnitPrice,
    decimal TotalPrice,
    DateTime ServiceDate
);

public record CreateBillItemRequest(
    [Required] string Description,
    [Required] BillItemType ItemType,
    [Required] int Quantity,
    [Required] decimal UnitPrice,
    [Required] DateTime ServiceDate
);

public record DiscountRequest(
    [Required] decimal DiscountAmount,
    string? Notes
);

public record InvoiceDto(
    Guid BillId,
    string GuestFullName,
    string GuestEmail,
    string GuestPhone,
    string RoomNumber,
    DateTime CheckInDate,
    DateTime CheckOutDate,
    List<BillItemDto> Items,
    decimal SubTotal,
    decimal DiscountAmount,
    decimal TaxAmount,
    decimal FinalAmount,
    bool IsPaid,
    List<PaymentDto> Payments
);
