using FluentValidation;
using HotelOS.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace HotelOS.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IGuestService, GuestService>();
        services.AddScoped<IRoomService, RoomService>();
        services.AddScoped<IReservationService, ReservationService>();
        services.AddScoped<IHousekeepingService, HousekeepingService>();
        services.AddScoped<IRoomServiceOrderService, RoomServiceOrderService>();
        services.AddScoped<IMaintenanceService, MaintenanceService>();
        services.AddScoped<IBillingService, BillingService>();
        services.AddScoped<IPaymentService, PaymentService>();
        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<IDashboardService, DashboardService>();

        // Register all validators from the assembly
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly);

        return services;
    }
}
