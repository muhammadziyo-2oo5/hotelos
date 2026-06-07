namespace HotelOS.Application.DTOs;

public record DashboardStatsDto(
    int OccupiedRooms,
    int AvailableRooms,
    int DirtyRooms,
    int CleaningRooms,
    int MaintenanceRooms,
    int TotalRooms,
    int ActiveGuests,
    int ActiveOrders,
    int PendingMaintenanceRequests,
    decimal TodayRevenue
);

public record RevenueStatsDto(
    decimal TotalRevenue,
    decimal RoomRevenue,
    decimal FoodRevenue,
    decimal MiniBarRevenue,
    decimal OtherRevenue,
    List<MonthlyRevenueItemDto> MonthlyRevenue
);

public record MonthlyRevenueItemDto(
    string Month,
    decimal Amount
);
