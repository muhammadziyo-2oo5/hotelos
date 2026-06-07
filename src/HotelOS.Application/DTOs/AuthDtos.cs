using System.ComponentModel.DataAnnotations;
using HotelOS.Domain.Enums;

namespace HotelOS.Application.DTOs;

public record RegisterRequest(
    [Required] string Username,
    [Required][EmailAddress] string Email,
    [Required] string Password,
    [Required] string FirstName,
    [Required] string LastName,
    [Required] UserRole Role
);

public record LoginRequest(
    [Required] string Username,
    [Required] string Password
);

public record LoginResponse(
    string Token,
    string RefreshToken,
    DateTime Expiration,
    UserDto User
);

public record RefreshTokenRequest(
    [Required] string Token,
    [Required] string RefreshToken
);

public record UserDto(
    Guid Id,
    string Username,
    string Email,
    string FirstName,
    string LastName,
    UserRole Role,
    bool IsActive
);
