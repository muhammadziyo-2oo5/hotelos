using System.ComponentModel.DataAnnotations;
using HotelOS.Domain.Enums;

namespace HotelOS.Application.DTOs;

public record OrderDto(
    Guid Id,
    Guid GuestId,
    string GuestFullName,
    Guid RoomId,
    string RoomNumber,
    string OrderNumber,
    OrderStatus Status,
    decimal TotalAmount,
    string? Notes,
    DateTime? DeliveredAt,
    Guid? AssignedToId,
    string? AssignedToName,
    List<OrderItemDto> Items,
    DateTime CreatedAt
);

public record OrderItemDto(
    Guid Id,
    string ItemName,
    string? Description,
    int Quantity,
    decimal UnitPrice,
    decimal TotalPrice,
    string? Notes
);

public record CreateOrderRequest(
    [Required] Guid GuestId,
    [Required] Guid RoomId,
    [Required] List<CreateOrderItemRequest> Items,
    string? Notes
);

public record CreateOrderItemRequest(
    [Required] string ItemName,
    string? Description,
    [Required] int Quantity,
    [Required] decimal UnitPrice,
    string? Notes
);

public record UpdateOrderStatusRequest(
    OrderStatus? Status,
    Guid? AssignedToId
);
