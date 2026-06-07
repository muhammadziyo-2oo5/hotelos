using HotelOS.Domain.Enums;

namespace HotelOS.Application.DTOs;

public record NotificationDto(
    Guid Id,
    Guid UserId,
    string Title,
    string Message,
    NotificationType Type,
    bool IsRead,
    DateTime? ReadAt,
    DateTime CreatedAt
);
