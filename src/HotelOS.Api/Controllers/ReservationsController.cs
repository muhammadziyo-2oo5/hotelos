using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using HotelOS.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReservationsController : ControllerBase
{
    private readonly IReservationService _reservationService;

    public ReservationsController(IReservationService reservationService)
    {
        _reservationService = reservationService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] ReservationStatus? status,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10)
    {
        var reservations = await _reservationService.GetAllAsync();

        if (status.HasValue)
        {
            reservations = reservations.Where(r => r.Status == status.Value);
        }

        if (from.HasValue)
        {
            reservations = reservations.Where(r => r.CheckInDate >= from.Value);
        }

        if (to.HasValue)
        {
            reservations = reservations.Where(r => r.CheckOutDate <= to.Value);
        }

        reservations = reservations.OrderByDescending(r => r.CreatedAt);

        var totalCount = reservations.Count();
        var pagedReservations = reservations
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        Response.Headers.Add("X-Total-Count", totalCount.ToString());

        return Ok(pagedReservations);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var res = await _reservationService.GetByIdAsync(id);
        return Ok(res);
    }

    [HttpGet("{id:guid}/eligible-rooms")]
    public async Task<IActionResult> GetEligibleRooms(Guid id)
    {
        var rooms = await _reservationService.GetEligibleRoomsForAssignmentAsync(id);
        return Ok(rooms);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateReservationRequest request)
    {
        var res = await _reservationService.CreateAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = res.Id }, res);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateReservationRequest request)
    {
        var res = await _reservationService.UpdateAsync(id, request);
        return Ok(res);
    }

    [HttpPost("{id:guid}/check-in")]
    public async Task<IActionResult> CheckIn(Guid id, [FromBody] CheckInRequest request)
    {
        var res = await _reservationService.CheckInAsync(id, request);
        return Ok(res);
    }

    [HttpPost("{id:guid}/check-out")]
    public async Task<IActionResult> CheckOut(Guid id)
    {
        var res = await _reservationService.CheckOutAsync(id);
        return Ok(res);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Cancel(Guid id)
    {
        var result = await _reservationService.CancelAsync(id);
        if (!result) return NotFound();
        return NoContent();
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<IActionResult> CancelPost(Guid id)
    {
        var result = await _reservationService.CancelAsync(id);
        if (!result) return NotFound(new { message = "Booking not found." });
        return Ok(new { success = true, message = "Booking cancelled successfully." });
    }
}
