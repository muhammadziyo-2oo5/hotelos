using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class KitchenController : ControllerBase
{
    private readonly IRoomServiceOrderService _orderService;

    public KitchenController(IRoomServiceOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet("queue")]
    [HttpGet("orders")]
    [HttpGet("orders/active")]
    [Authorize(Roles = "Administrator,KitchenStaff,HotelManager")]
    public async Task<IActionResult> GetQueue()
    {
        var queue = await _orderService.GetKitchenQueueAsync();
        return Ok(queue);
    }

    [HttpPost("orders/{orderId:guid}/status")]
    [Authorize(Roles = "Administrator,KitchenStaff,HotelManager")]
    public async Task<IActionResult> UpdateStatus(Guid orderId, [FromBody] UpdateOrderStatusRequest request)
    {
        var order = await _orderService.UpdateOrderStatusAsync(orderId, request);
        return Ok(order);
    }
}
