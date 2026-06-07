using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class GuestsController : ControllerBase
{
    private readonly IGuestService _guestService;

    public GuestsController(IGuestService guestService)
    {
        _guestService = guestService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? sortBy = null)
    {
        var guests = await _guestService.SearchAsync(search ?? string.Empty);

        // Sorting
        if (!string.IsNullOrEmpty(sortBy))
        {
            guests = sortBy.ToLower() switch
            {
                "lastname" => guests.OrderBy(g => g.LastName),
                "firstname" => guests.OrderBy(g => g.FirstName),
                "email" => guests.OrderBy(g => g.Email),
                "createdat" => guests.OrderBy(g => g.CreatedAt),
                _ => guests.OrderBy(g => g.LastName)
            };
        }
        else
        {
            guests = guests.OrderBy(g => g.LastName);
        }

        // Pagination
        var totalCount = guests.Count();
        var pagedGuests = guests
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        Response.Headers.Add("X-Total-Count", totalCount.ToString());

        return Ok(pagedGuests);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var guest = await _guestService.GetByIdAsync(id);
        return Ok(guest);
    }

    [HttpGet("{id:guid}/history")]
    public async Task<IActionResult> GetHistory(Guid id)
    {
        var history = await _guestService.GetHistoryAsync(id);
        return Ok(history);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateGuestRequest request)
    {
        var guest = await _guestService.CreateAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = guest.Id }, guest);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateGuestRequest request)
    {
        var guest = await _guestService.UpdateAsync(id, request);
        return Ok(guest);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Administrator,HotelManager")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var result = await _guestService.DeleteAsync(id);
        if (!result) return NotFound();
        return NoContent();
    }
}
