using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using HotelOS.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class RoomsController : ControllerBase
{
    private readonly IRoomService _roomService;

    public RoomsController(IRoomService roomService)
    {
        _roomService = roomService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] RoomStatus? status,
        [FromQuery] int? floor,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? sortBy = null)
    {
        var rooms = await _roomService.GetAllAsync();

        if (status.HasValue)
        {
            rooms = rooms.Where(r => r.Status == status.Value);
        }

        if (floor.HasValue)
        {
            rooms = rooms.Where(r => r.Floor == floor.Value);
        }

        // Sorting
        if (!string.IsNullOrEmpty(sortBy))
        {
            rooms = sortBy.ToLower() switch
            {
                "roomnumber" => rooms.OrderBy(r => r.RoomNumber),
                "pricepernight" => rooms.OrderBy(r => r.PricePerNight),
                "floor" => rooms.OrderBy(r => r.Floor),
                "status" => rooms.OrderBy(r => r.Status),
                _ => rooms.OrderBy(r => r.RoomNumber)
            };
        }
        else
        {
            rooms = rooms.OrderBy(r => r.RoomNumber);
        }

        // Pagination
        var totalCount = rooms.Count();
        var pagedRooms = rooms
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        Response.Headers.Add("X-Total-Count", totalCount.ToString());

        return Ok(pagedRooms);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var room = await _roomService.GetByIdAsync(id);
        return Ok(room);
    }

    [HttpGet("available")]
    public async Task<IActionResult> GetAvailable(
        [FromQuery] DateTime checkIn,
        [FromQuery] DateTime checkOut,
        [FromQuery] RoomType? type)
    {
        var rooms = await _roomService.GetAvailableRoomsAsync(checkIn, checkOut, type);
        return Ok(rooms);
    }

    [HttpPost]
    [Authorize(Roles = "Administrator,HotelManager")]
    public async Task<IActionResult> CreateRoom([FromBody] CreateRoomRequest request)
    {
        var room = await _roomService.CreateRoomAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = room.Id }, room);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Administrator,HotelManager")]
    public async Task<IActionResult> UpdateRoom(Guid id, [FromBody] UpdateRoomRequest request)
    {
        var room = await _roomService.UpdateRoomAsync(id, request);
        return Ok(room);
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] RoomStatus status)
    {
        var userRoleClaim = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;

        if (userRoleClaim != "Administrator" && userRoleClaim != "HotelManager")
        {
            if (userRoleClaim == "Receptionist")
            {
                // Receptionist is allowed to set: Available, Reserved, Occupied, Dirty.
                if (status == RoomStatus.Cleaning || status == RoomStatus.Clean || status == RoomStatus.Maintenance)
                {
                    return Forbid();
                }
            }
            else if (userRoleClaim == "Housekeeping")
            {
                // Housekeeping can only toggle Cleaning, Clean, and Dirty.
                if (status != RoomStatus.Cleaning && status != RoomStatus.Clean && status != RoomStatus.Dirty)
                {
                    return Forbid();
                }
            }
            else if (userRoleClaim == "MaintenanceStaff")
            {
                // MaintenanceStaff can toggle Maintenance status, but not Reserved, Occupied, or Cleaning.
                if (status == RoomStatus.Reserved || status == RoomStatus.Occupied || status == RoomStatus.Cleaning)
                {
                    return Forbid();
                }
            }
            else
            {
                return Forbid();
            }
        }

        var success = await _roomService.UpdateRoomStatusAsync(id, status);
        if (!success) return NotFound();
        return NoContent();
    }

    [HttpGet("types")]
    public async Task<IActionResult> GetAllRoomTypes()
    {
        var types = await _roomService.GetAllRoomTypesAsync();
        return Ok(types);
    }

    [HttpPost("types")]
    [Authorize(Roles = "Administrator,HotelManager")]
    public async Task<IActionResult> CreateRoomType([FromBody] CreateRoomTypeRequest request)
    {
        var type = await _roomService.CreateRoomTypeAsync(request);
        return Ok(type);
    }
}
