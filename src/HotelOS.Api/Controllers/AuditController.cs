using HotelOS.Domain.Interfaces;
using HotelOS.Application.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,HotelManager")]
public class AuditController : ControllerBase
{
    private readonly IUnitOfWork _unitOfWork;

    public AuditController(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    [HttpGet]
    public async Task<IActionResult> GetAuditLogs(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] string? entityName)
    {
        var fromDate = from ?? DateTime.UtcNow.AddDays(-7);
        var toDate = to ?? DateTime.UtcNow;

        var logs = await _unitOfWork.AuditLogs.GetByDateRangeAsync(fromDate, toDate);

        if (!string.IsNullOrEmpty(entityName))
        {
            logs = logs.Where(l => l.EntityName.Equals(entityName, StringComparison.OrdinalIgnoreCase));
        }

        var dtos = logs.Select(l => new AuditLogDto(
            l.Id,
            l.UserId,
            l.User?.Username ?? "System",
            l.Action,
            l.EntityName,
            l.EntityId,
            l.OldValues,
            l.NewValues,
            l.IpAddress,
            l.CreatedAt
        ));

        return Ok(dtos);
    }
}
