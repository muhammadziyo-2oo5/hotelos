using HotelOS.Application.DTOs;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IBillingService
{
    Task<BillDto> GetBillByReservationIdAsync(Guid reservationId);
    Task<BillDto> AddBillItemAsync(Guid billId, CreateBillItemRequest request);
    Task<BillDto> ApplyDiscountAsync(Guid billId, DiscountRequest request);
    Task<InvoiceDto> GenerateInvoiceAsync(Guid billId);
    Task<BillDto> GetBillByIdAsync(Guid id);
}

public class BillingService : IBillingService
{
    private readonly IUnitOfWork _unitOfWork;

    public BillingService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<BillDto> GetBillByIdAsync(Guid id)
    {
        var bill = await _unitOfWork.Bills.GetBillWithDetailsAsync(id);
        if (bill == null) throw new KeyNotFoundException($"Bill with ID {id} not found.");
        return MapToDto(bill);
    }

    public async Task<BillDto> GetBillByReservationIdAsync(Guid reservationId)
    {
        var bill = await _unitOfWork.Bills.GetBillByReservationAsync(reservationId);
        if (bill == null) throw new KeyNotFoundException($"Bill for reservation {reservationId} not found.");
        
        // Ensure loaded details
        var detailedBill = await _unitOfWork.Bills.GetBillWithDetailsAsync(bill.Id);
        return MapToDto(detailedBill!);
    }

    public async Task<BillDto> AddBillItemAsync(Guid billId, CreateBillItemRequest request)
    {
        var bill = await _unitOfWork.Bills.GetBillWithDetailsAsync(billId);
        if (bill == null) throw new KeyNotFoundException($"Bill with ID {billId} not found.");
        
        if (bill.IsPaid) throw new InvalidOperationException("Cannot add charges to an already paid bill.");

        var itemTotal = request.Quantity * request.UnitPrice;
        
        var billItem = new BillItem
        {
            BillId = billId,
            Description = request.Description,
            ItemType = request.ItemType,
            Quantity = request.Quantity,
            UnitPrice = request.UnitPrice,
            TotalPrice = itemTotal,
            ServiceDate = request.ServiceDate
        };

        bill.Items.Add(billItem);

        // Recalculate Totals
        RecalculateTotals(bill);

        _unitOfWork.Bills.Update(bill);
        await _unitOfWork.SaveChangesAsync();

        return MapToDto(bill);
    }

    public async Task<BillDto> ApplyDiscountAsync(Guid billId, DiscountRequest request)
    {
        var bill = await _unitOfWork.Bills.GetBillWithDetailsAsync(billId);
        if (bill == null) throw new KeyNotFoundException($"Bill with ID {billId} not found.");
        
        if (bill.IsPaid) throw new InvalidOperationException("Cannot apply discounts to an already paid bill.");

        bill.DiscountAmount = request.DiscountAmount;
        if (!string.IsNullOrWhiteSpace(request.Notes))
        {
            bill.Notes = string.IsNullOrWhiteSpace(bill.Notes) ? request.Notes : $"{bill.Notes} | Discount Notes: {request.Notes}";
        }

        // Add discount as a negative item if we want to show it in itemization
        var discountItem = bill.Items.FirstOrDefault(i => i.ItemType == BillItemType.Discount);
        if (discountItem != null)
        {
            discountItem.UnitPrice = -request.DiscountAmount;
            discountItem.TotalPrice = -request.DiscountAmount;
            discountItem.Description = $"Applied Discount: {request.Notes ?? "Manager Discretion"}";
        }
        else
        {
            bill.Items.Add(new BillItem
            {
                BillId = billId,
                Description = $"Applied Discount: {request.Notes ?? "Manager Discretion"}",
                ItemType = BillItemType.Discount,
                Quantity = 1,
                UnitPrice = -request.DiscountAmount,
                TotalPrice = -request.DiscountAmount,
                ServiceDate = DateTime.UtcNow
            });
        }

        RecalculateTotals(bill);

        _unitOfWork.Bills.Update(bill);
        await _unitOfWork.SaveChangesAsync();

        return MapToDto(bill);
    }

    public async Task<InvoiceDto> GenerateInvoiceAsync(Guid billId)
    {
        var bill = await _unitOfWork.Bills.GetBillWithDetailsAsync(billId);
        if (bill == null) throw new KeyNotFoundException($"Bill with ID {billId} not found.");

        var reservation = await _unitOfWork.Reservations.GetReservationWithDetailsAsync(bill.ReservationId);
        if (reservation == null) throw new KeyNotFoundException("Reservation details not found.");

        var payments = await _unitOfWork.Payments.GetPaymentsByBillAsync(billId);

        return new InvoiceDto(
            bill.Id,
            $"{bill.Guest?.FirstName} {bill.Guest?.LastName}",
            bill.Guest?.Email ?? string.Empty,
            bill.Guest?.Phone ?? string.Empty,
            reservation.Room?.RoomNumber ?? "Unassigned",
            reservation.CheckInDate,
            reservation.CheckOutDate,
            bill.Items.Select(MapItemToDto).ToList(),
            bill.TotalAmount,
            bill.DiscountAmount,
            bill.TaxAmount,
            bill.FinalAmount,
            bill.IsPaid,
            payments.Select(p => new PaymentDto(p.Id, p.BillId, p.Amount, p.PaymentMethod, p.Status, p.TransactionReference, p.PaidAt, p.Notes)).ToList()
        );
    }

    private static void RecalculateTotals(Bill bill)
    {
        // Exclude discount items from Subtotal if we track it separately, or sum all normal charges
        var subtotal = bill.Items.Where(i => i.ItemType != BillItemType.Discount).Sum(i => i.TotalPrice);
        bill.TotalAmount = subtotal;

        // Discount is specified by bill.DiscountAmount
        var discount = bill.Items.Where(i => i.ItemType == BillItemType.Discount).Sum(i => i.TotalPrice);
        bill.DiscountAmount = Math.Abs(discount); // keep positive

        bill.TaxAmount = (subtotal - bill.DiscountAmount) * 0.10m; // 10% Tax
        if (bill.TaxAmount < 0) bill.TaxAmount = 0;

        bill.FinalAmount = subtotal - bill.DiscountAmount + bill.TaxAmount;
        if (bill.FinalAmount < 0) bill.FinalAmount = 0;
    }

    private static BillDto MapToDto(Bill bill)
    {
        return new BillDto(
            bill.Id,
            bill.ReservationId,
            bill.GuestId,
            bill.Guest != null ? $"{bill.Guest.FirstName} {bill.Guest.LastName}" : "Unknown",
            bill.TotalAmount,
            bill.DiscountAmount,
            bill.TaxAmount,
            bill.FinalAmount,
            bill.IsPaid,
            bill.Notes,
            bill.Items.Select(MapItemToDto).ToList(),
            bill.CreatedAt,
            bill.UpdatedAt
        );
    }

    private static BillItemDto MapItemToDto(BillItem item)
    {
        return new BillItemDto(
            item.Id,
            item.BillId,
            item.Description,
            item.ItemType,
            item.Quantity,
            item.UnitPrice,
            item.TotalPrice,
            item.ServiceDate
        );
    }
}
