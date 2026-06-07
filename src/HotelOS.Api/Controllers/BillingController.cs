using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BillingController : ControllerBase
{
    private readonly IBillingService _billingService;

    public BillingController(IBillingService billingService)
    {
        _billingService = billingService;
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var bill = await _billingService.GetBillByIdAsync(id);
        return Ok(bill);
    }

    [HttpGet("reservations/{reservationId:guid}")]
    public async Task<IActionResult> GetByReservation(Guid reservationId)
    {
        var bill = await _billingService.GetBillByReservationIdAsync(reservationId);
        return Ok(bill);
    }

    [HttpPost("{id:guid}/items")]
    public async Task<IActionResult> AddItem(Guid id, [FromBody] CreateBillItemRequest request)
    {
        var bill = await _billingService.AddBillItemAsync(id, request);
        return Ok(bill);
    }

    [HttpPost("{id:guid}/discount")]
    [Authorize(Roles = "Administrator,HotelManager")]
    public async Task<IActionResult> ApplyDiscount(Guid id, [FromBody] DiscountRequest request)
    {
        var bill = await _billingService.ApplyDiscountAsync(id, request);
        return Ok(bill);
    }

    [HttpGet("{id:guid}/invoice")]
    public async Task<IActionResult> GetInvoice(Guid id)
    {
        var invoice = await _billingService.GenerateInvoiceAsync(id);
        return Ok(invoice);
    }
}
