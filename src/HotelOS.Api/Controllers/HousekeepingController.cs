using HotelOS.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class HousekeepingController : ControllerBase
{
    private readonly IHousekeepingService _housekeepingService;

    public HousekeepingController(IHousekeepingService housekeepingService)
    {
        _housekeepingService = housekeepingService;
    }

    [HttpGet("queue")]
    [HttpGet("dirty")]
    [Authorize(Roles = "Administrator,HotelManager,Housekeeping")]
    public async Task<IActionResult> GetQueue()
    {
        var queue = await _housekeepingService.GetCleaningQueueAsync();
        return Ok(queue);
    }

    [HttpPost("rooms/{roomId:guid}/start")]
    [HttpPost("start/{roomId:guid}")]
    [Authorize(Roles = "Administrator,HotelManager,Housekeeping")]
    public async Task<IActionResult> StartCleaning(Guid roomId)
    {
        try
        {
            var room = await _housekeepingService.StartCleaningAsync(roomId);
            return Ok(room);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost("rooms/{roomId:guid}/complete")]
    [HttpPost("complete/{roomId:guid}")]
    [Authorize(Roles = "Administrator,HotelManager,Housekeeping")]
    public async Task<IActionResult> CompleteCleaning(Guid roomId)
    {
        try
        {
            var room = await _housekeepingService.CompleteCleaningAsync(roomId);
            return Ok(room);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost("rooms/{roomId:guid}/maintenance")]
    [Authorize(Roles = "Administrator,HotelManager,MaintenanceStaff")]
    public async Task<IActionResult> PutInMaintenance(Guid roomId)
    {
        try
        {
            var room = await _housekeepingService.PutInMaintenanceAsync(roomId);
            return Ok(room);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }
}
