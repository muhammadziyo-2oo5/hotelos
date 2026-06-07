using HotelOS.Application.DTOs;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IDashboardService
{
    Task<DashboardStatsDto> GetStatsAsync();
    Task<RevenueStatsDto> GetRevenueStatsAsync();
}

public class DashboardService : IDashboardService
{
    private readonly IUnitOfWork _unitOfWork;

    public DashboardService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<DashboardStatsDto> GetStatsAsync()
    {
        var allRooms = await _unitOfWork.Rooms.GetAllAsync();
        var roomsList = allRooms.ToList();

        var occupied = roomsList.Count(r => r.Status == RoomStatus.Occupied);
        var available = roomsList.Count(r => r.Status == RoomStatus.Available || r.Status == RoomStatus.Clean);
        var dirty = roomsList.Count(r => r.Status == RoomStatus.Dirty);
        var cleaning = roomsList.Count(r => r.Status == RoomStatus.Cleaning);
        var maintenance = roomsList.Count(r => r.Status == RoomStatus.Maintenance);

        var activeReservations = await _unitOfWork.Reservations.GetActiveReservationsAsync();
        var checkedInGuestsCount = activeReservations.Count(r => r.Status == ReservationStatus.CheckedIn);

        var activeOrders = await _unitOfWork.Orders.GetActiveOrdersAsync();
        var activeOrdersCount = activeOrders.Count();

        var activeMaintenance = await _unitOfWork.MaintenanceRequests.GetActiveRequestsAsync();
        var pendingMaintenanceCount = activeMaintenance.Count();

        // Calculate today's revenue from payments
        var startOfToday = DateTime.UtcNow.Date;
        var endOfToday = startOfToday.AddDays(1).AddTicks(-1);
        var todayPayments = await _unitOfWork.Payments.GetPaymentHistoryAsync(startOfToday, endOfToday);
        var todayRevenue = todayPayments.Where(p => p.Status == PaymentStatus.Completed).Sum(p => p.Amount);

        return new DashboardStatsDto(
            occupied,
            available,
            dirty,
            cleaning,
            maintenance,
            roomsList.Count,
            checkedInGuestsCount,
            activeOrdersCount,
            pendingMaintenanceCount,
            todayRevenue
        );
    }

    public async Task<RevenueStatsDto> GetRevenueStatsAsync()
    {
        // Calculate all revenue details
        var startOfYear = new DateTime(DateTime.UtcNow.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var endOfYear = startOfYear.AddYears(1).AddTicks(-1);

        var yearPayments = await _unitOfWork.Payments.GetPaymentHistoryAsync(startOfYear, endOfYear);
        var completedPayments = yearPayments.Where(p => p.Status == PaymentStatus.Completed).ToList();
        var totalRevenue = completedPayments.Sum(p => p.Amount);

        // Fetch detailed bill items to categorize revenue
        var bills = await _unitOfWork.Bills.GetAllAsync();
        var paidBillIds = completedPayments.Select(p => p.BillId).Distinct().ToHashSet();

        decimal roomRev = 0;
        decimal foodRev = 0;
        decimal minibarRev = 0;
        decimal otherRev = 0;

        foreach (var bill in bills)
        {
            if (paidBillIds.Contains(bill.Id))
            {
                // We must query full bill details
                var detailedBill = await _unitOfWork.Bills.GetBillWithDetailsAsync(bill.Id);
                if (detailedBill != null)
                {
                    foreach (var item in detailedBill.Items)
                    {
                        switch (item.ItemType)
                        {
                            case BillItemType.RoomCharge:
                            case BillItemType.LateCheckoutCharge:
                                roomRev += item.TotalPrice;
                                break;
                            case BillItemType.FoodCharge:
                                foodRev += item.TotalPrice;
                                break;
                            case BillItemType.MiniBarCharge:
                                minibarRev += item.TotalPrice;
                                break;
                            default:
                                otherRev += item.TotalPrice;
                                break;
                        }
                    }
                }
            }
        }

        // Aggregate monthly revenue for chart
        var monthlyData = completedPayments
            .GroupBy(p => p.PaidAt.HasValue ? p.PaidAt.Value.ToString("yyyy-MM") : "Unknown")
            .Select(g => new MonthlyRevenueItemDto(g.Key, g.Sum(p => p.Amount)))
            .OrderBy(x => x.Month)
            .ToList();

        return new RevenueStatsDto(
            totalRevenue,
            roomRev,
            foodRev,
            minibarRev,
            otherRev,
            monthlyData
        );
    }
}
