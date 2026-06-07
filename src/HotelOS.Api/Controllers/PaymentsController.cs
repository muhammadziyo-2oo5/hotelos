using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentsController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpPost("bills/{billId:guid}")]
    public async Task<IActionResult> ProcessPayment(Guid billId, [FromBody] ProcessPaymentRequest request)
    {
        var payment = await _paymentService.ProcessPaymentAsync(billId, request);
        return Ok(payment);
    }

    [HttpGet("bills/{billId:guid}")]
    public async Task<IActionResult> GetPaymentsForBill(Guid billId)
    {
        var payments = await _paymentService.GetPaymentsForBillAsync(billId);
        return Ok(payments);
    }

    [HttpGet("history")]
    [Authorize(Roles = "Administrator,HotelManager")]
    public async Task<IActionResult> GetHistory([FromQuery] DateTime from, [FromQuery] DateTime to)
    {
        var history = await _paymentService.GetPaymentHistoryAsync(from, to);
        return Ok(history);
    }
}
