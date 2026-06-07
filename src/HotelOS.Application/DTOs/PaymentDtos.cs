using System.ComponentModel.DataAnnotations;
using HotelOS.Domain.Enums;

namespace HotelOS.Application.DTOs;

public record PaymentDto(
    Guid Id,
    Guid BillId,
    decimal Amount,
    PaymentMethod PaymentMethod,
    PaymentStatus Status,
    string TransactionReference,
    DateTime? PaidAt,
    string? Notes
);

public record ProcessPaymentRequest(
    [Required] decimal Amount,
    [Required] PaymentMethod PaymentMethod,
    [Required] string TransactionReference,
    string? Notes
);
