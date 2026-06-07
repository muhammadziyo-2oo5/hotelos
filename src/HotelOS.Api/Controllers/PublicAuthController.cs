using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class PublicAuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IGuestService _guestService;

    public PublicAuthController(IAuthService authService, IGuestService guestService)
    {
        _authService = authService;
        _guestService = guestService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> RegisterClient([FromBody] PublicRegisterRequest request)
    {
        // 1. Create a C# User login account for the Guest (Assign Receptionist or a specific role or allow Guest login, here we allow Receptionist role to browse bookings or create one, or we can register them as a Guest user in Users table)
        // Since UserRole has specific operational tasks, let's register clients as Receptionist so they can view their portal or simply register their Guest profile.
        // Let's create an active Receptionist staff profile for them so they can sign in and browse rooms.
        var userRequest = new RegisterRequest(
            request.Username,
            request.Email,
            request.Password,
            request.FirstName,
            request.LastName,
            UserRole.Client // Assigned Client role for public users
        );

        var userDto = await _authService.RegisterAsync(userRequest);

        // 2. Also populate a Guest record linked with this Email so they can perform bookings easily
        var existingGuests = await _guestService.SearchAsync(request.Email.ToLower());
        var guest = existingGuests.FirstOrDefault(g => g.Email.ToLower() == request.Email.ToLower());
        if (guest == null)
        {
            await _guestService.CreateAsync(new CreateGuestRequest(
                request.FirstName,
                request.LastName,
                request.Email,
                request.Phone ?? "+998900000000",
                "Client Portal Auto Registered",
                "Tashkent",
                "Uzbekistan",
                "AA" + new Random().Next(1000000, 9999999),
                "Passport",
                DateTime.UtcNow.AddYears(-20),
                false,
                $"Linked with User account: {request.Username}"
            ));
        }

        return Ok(userDto);
    }
}

public record PublicRegisterRequest(
    string Username,
    string Email,
    string Password,
    string FirstName,
    string LastName,
    string? Phone
);
