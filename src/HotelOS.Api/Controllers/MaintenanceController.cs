using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MaintenanceController : ControllerBase
{
    private readonly IMaintenanceService _maintenanceService;

    public MaintenanceController(IMaintenanceService maintenanceService)
    {
        _maintenanceService = maintenanceService;
    }

    [HttpGet]
    [HttpGet("queue")]
    [HttpGet("active")]
    [Authorize(Roles = "Administrator,HotelManager,MaintenanceStaff,Receptionist")]
    public async Task<IActionResult> GetQueue()
    {
        var queue = await _maintenanceService.GetActiveRequestsQueueAsync();
        return Ok(queue);
    }

    [HttpGet("{id:guid}")]
    [Authorize(Roles = "Administrator,HotelManager,MaintenanceStaff,Receptionist")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var request = await _maintenanceService.GetByIdAsync(id);
        return Ok(request);
    }

    [HttpGet("rooms/{roomId:guid}")]
    [Authorize(Roles = "Administrator,HotelManager,MaintenanceStaff,Receptionist")]
    public async Task<IActionResult> GetByRoom(Guid roomId)
    {
        var requests = await _maintenanceService.GetRequestsByRoomAsync(roomId);
        return Ok(requests);
    }

    [HttpGet("staff/{staffId:guid}")]
    [Authorize(Roles = "Administrator,HotelManager,MaintenanceStaff")]
    public async Task<IActionResult> GetByStaff(Guid staffId)
    {
        var requests = await _maintenanceService.GetRequestsByStaffAsync(staffId);
        return Ok(requests);
    }

    [HttpPost]
    [Authorize(Roles = "Administrator,HotelManager,MaintenanceStaff,Receptionist,Housekeeping")]
    public async Task<IActionResult> Create([FromBody] CreateMaintenanceRequest request)
    {
        var result = await _maintenanceService.CreateRequestAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPost("{id:guid}/assign")]
    [Authorize(Roles = "Administrator,HotelManager")]
    public async Task<IActionResult> Assign(Guid id, [FromBody] AssignStaffRequest request)
    {
        var staffId = request.UserId ?? request.StaffId;
        if (!staffId.HasValue)
            return BadRequest("Either userId or staffId must be provided.");
        var result = await _maintenanceService.AssignStaffAsync(id, staffId.Value);
        return Ok(result);
    }

    [HttpPost("{id:guid}/resolve")]
    [Authorize(Roles = "Administrator,HotelManager,MaintenanceStaff")]
    public async Task<IActionResult> Resolve(Guid id, [FromBody] ResolveMaintenanceRequest request)
    {
        var result = await _maintenanceService.ResolveRequestAsync(id, request);
        return Ok(result);
    }
}
