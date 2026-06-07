namespace HotelOS.Application.DTOs;

public record AuditLogDto(
    Guid Id,
    Guid? UserId,
    string? Username,
    string Action,
    string EntityName,
    string EntityId,
    string? OldValues,
    string? NewValues,
    string IpAddress,
    DateTime CreatedAt
);
