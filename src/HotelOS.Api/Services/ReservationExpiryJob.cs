using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace HotelOS.Api.Services;

public class ReservationExpiryJob : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<ReservationExpiryJob> _logger;

    public ReservationExpiryJob(IServiceProvider serviceProvider, ILogger<ReservationExpiryJob> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Reservation Expiry Background Service is starting.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CheckExpiredReservationsAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "An error occurred while checking expired reservations.");
            }

            // Check every 1 minute
            await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
        }

        _logger.LogInformation("Reservation Expiry Background Service is stopping.");
    }

    private async Task CheckExpiredReservationsAsync()
    {
        using var scope = _serviceProvider.CreateScope();
        var unitOfWork = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();
        var notificationService = scope.ServiceProvider.GetRequiredService<Application.Services.INotificationService>();

        var reservations = await unitOfWork.Reservations.GetAllAsync();
        var now = DateTime.UtcNow;

        // Find Confirmed or Pending reservations that are older than 15 minutes and have an unpaid bill
        var pendingReservations = reservations
            .Where(r => (r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.Pending) 
                        && r.CreatedAt <= now.AddMinutes(-15))
            .ToList();

        foreach (var reservation in pendingReservations)
        {
            var bill = await unitOfWork.Bills.GetBillByReservationAsync(reservation.Id);
            if (bill != null && !bill.IsPaid)
            {
                _logger.LogInformation("Releasing reservation {Id} for Guest {GuestId} due to non-payment within 15 minutes.", reservation.Id, reservation.GuestId);

                // Change reservation status to Cancelled
                reservation.Status = ReservationStatus.Cancelled;
                reservation.UpdatedAt = now;
                unitOfWork.Reservations.Update(reservation);

                // Revert Room status to Available if it was Reserved
                if (reservation.RoomId.HasValue)
                {
                    var room = await unitOfWork.Rooms.GetByIdAsync(reservation.RoomId.Value);
                    if (room != null && room.Status == RoomStatus.Reserved)
                    {
                        room.Status = RoomStatus.Available;
                        room.UpdatedAt = now;
                        unitOfWork.Rooms.Update(room);
                    }
                }

                await unitOfWork.SaveChangesAsync();

                // Send notification
                await notificationService.SendSystemNotificationAsync(
                    "Reservation Expired",
                    $"Reservation {reservation.Id} was auto-released because payment was not completed within 15 minutes.",
                    NotificationType.CheckOut // Using checkout type or checkin type as general alerts
                );
            }
        }
    }
}
