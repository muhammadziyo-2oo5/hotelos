namespace HotelOS.Domain.Interfaces;

public interface IUnitOfWork : IDisposable
{
    IGuestRepository Guests { get; }

    IRoomRepository Rooms { get; }

    IReservationRepository Reservations { get; }

    IBillRepository Bills { get; }

    IPaymentRepository Payments { get; }

    IOrderRepository Orders { get; }

    IMaintenanceRequestRepository MaintenanceRequests { get; }

    INotificationRepository Notifications { get; }

    IAuditLogRepository AuditLogs { get; }

    IUserRepository Users { get; }

    IRoomTypeRepository RoomTypes { get; }

    Task<int> SaveChangesAsync();

    Task BeginTransactionAsync();

    Task CommitTransactionAsync();

    Task RollbackTransactionAsync();
}
