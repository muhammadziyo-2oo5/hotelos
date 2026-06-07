using HotelOS.Application.DTOs;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IPaymentService
{
    Task<PaymentDto> ProcessPaymentAsync(Guid billId, ProcessPaymentRequest request);
    Task<IEnumerable<PaymentDto>> GetPaymentsForBillAsync(Guid billId);
    Task<IEnumerable<PaymentDto>> GetPaymentHistoryAsync(DateTime from, DateTime to);
}

public class PaymentService : IPaymentService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly INotificationService _notificationService;

    public PaymentService(IUnitOfWork unitOfWork, INotificationService notificationService)
    {
        _unitOfWork = unitOfWork;
        _notificationService = notificationService;
    }

    public async Task<PaymentDto> ProcessPaymentAsync(Guid billId, ProcessPaymentRequest request)
    {
        var bill = await _unitOfWork.Bills.GetBillWithDetailsAsync(billId);
        if (bill == null) throw new KeyNotFoundException($"Bill with ID {billId} not found.");
        
        if (bill.IsPaid) throw new InvalidOperationException("This bill is already fully paid.");

        var payment = new Payment
        {
            BillId = billId,
            Amount = request.Amount,
            PaymentMethod = request.PaymentMethod,
            Status = PaymentStatus.Completed, // Automatically mark completed for demo/simulated gateway
            TransactionReference = request.TransactionReference,
            PaidAt = DateTime.UtcNow,
            Notes = request.Notes
        };

        await _unitOfWork.Payments.AddAsync(payment);
        await _unitOfWork.SaveChangesAsync();

        // Check if total payments cover the final amount
        var payments = await _unitOfWork.Payments.GetPaymentsByBillAsync(billId);
        var totalPaid = payments.Where(p => p.Status == PaymentStatus.Completed).Sum(p => p.Amount);

        if (totalPaid >= bill.FinalAmount)
        {
            bill.IsPaid = true;
            bill.UpdatedAt = DateTime.UtcNow;
            _unitOfWork.Bills.Update(bill);
            await _unitOfWork.SaveChangesAsync();

            // Notify payment completion
            await _notificationService.SendSystemNotificationAsync(
                "Payment Completed",
                $"Bill for Guest {bill.Guest?.FirstName} {bill.Guest?.LastName} is paid in full. Amount: {totalPaid:C}",
                NotificationType.PaymentCompleted
            );
        }

        return MapToDto(payment);
    }

    public async Task<IEnumerable<PaymentDto>> GetPaymentsForBillAsync(Guid billId)
    {
        var payments = await _unitOfWork.Payments.GetPaymentsByBillAsync(billId);
        return payments.Select(MapToDto);
    }

    public async Task<IEnumerable<PaymentDto>> GetPaymentHistoryAsync(DateTime from, DateTime to)
    {
        var payments = await _unitOfWork.Payments.GetPaymentHistoryAsync(from, to);
        return payments.Select(MapToDto);
    }

    private static PaymentDto MapToDto(Payment payment)
    {
        return new PaymentDto(
            payment.Id,
            payment.BillId,
            payment.Amount,
            payment.PaymentMethod,
            payment.Status,
            payment.TransactionReference,
            payment.PaidAt,
            payment.Notes
        );
    }
}
