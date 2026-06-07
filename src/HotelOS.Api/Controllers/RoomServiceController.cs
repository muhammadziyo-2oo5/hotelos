using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class RoomServiceController : ControllerBase
{
    private readonly IRoomServiceOrderService _orderService;

    public RoomServiceController(IRoomServiceOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet("orders")]
    [Authorize(Roles = "Administrator,HotelManager,KitchenStaff,RoomServiceStaff,Receptionist")]
    public async Task<IActionResult> GetActiveOrders()
    {
        var orders = await _orderService.GetActiveOrdersAsync();
        return Ok(orders);
    }

    [HttpGet("orders/{id:guid}")]
    [Authorize(Roles = "Administrator,HotelManager,KitchenStaff,RoomServiceStaff,Receptionist")]
    public async Task<IActionResult> GetOrderById(Guid id)
    {
        var order = await _orderService.GetOrderByIdAsync(id);
        return Ok(order);
    }

    [HttpGet("rooms/{roomId:guid}/orders")]
    [Authorize(Roles = "Administrator,HotelManager,KitchenStaff,RoomServiceStaff,Receptionist")]
    public async Task<IActionResult> GetOrdersByRoom(Guid roomId)
    {
        var orders = await _orderService.GetOrdersByRoomAsync(roomId);
        return Ok(orders);
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Administrator,HotelManager,Receptionist,RoomServiceStaff")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderRequest request)
    {
        var order = await _orderService.CreateOrderAsync(request);
        return CreatedAtAction(nameof(GetOrderById), new { id = order.Id }, order);
    }

    [HttpPost("orders/{orderId:guid}/status")]
    [HttpPut("orders/{orderId:guid}/status")]
    [Authorize(Roles = "Administrator,HotelManager,KitchenStaff,RoomServiceStaff")]
    public async Task<IActionResult> UpdateStatus(Guid orderId, [FromBody] UpdateOrderStatusRequest request)
    {
        var order = await _orderService.UpdateOrderStatusAsync(orderId, request);
        return Ok(order);
    }

    [HttpPost("orders/{orderId:guid}/assign")]
    [Authorize(Roles = "Administrator,HotelManager")]
    public async Task<IActionResult> AssignOrder(Guid orderId, [FromBody] AssignStaffRequest request)
    {
        var staffId = request.UserId ?? request.StaffId;
        var updateReq = new UpdateOrderStatusRequest(null, staffId);
        var order = await _orderService.UpdateOrderStatusAsync(orderId, updateReq);
        return Ok(order);
    }
}
