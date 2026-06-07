using HotelOS.Domain.Interfaces;
using HotelOS.Infrastructure.Persistence.Repositories;
using Microsoft.EntityFrameworkCore.Storage;

namespace HotelOS.Infrastructure.Persistence;

public class UnitOfWork : IUnitOfWork
{
    private readonly HotelOSDbContext _context;
    private IDbContextTransaction? _transaction;

    public UnitOfWork(HotelOSDbContext context)
    {
        _context = context;
        Guests = new GuestRepository(_context);
        Rooms = new RoomRepository(_context);
        Reservations = new ReservationRepository(_context);
        Bills = new BillRepository(_context);
        Payments = new PaymentRepository(_context);
        Orders = new OrderRepository(_context);
        MaintenanceRequests = new MaintenanceRequestRepository(_context);
        Notifications = new NotificationRepository(_context);
        AuditLogs = new AuditLogRepository(_context);
        Users = new UserRepository(_context);
        RoomTypes = new RoomTypeRepository(_context);
    }

    public IGuestRepository Guests { get; }
    public IRoomRepository Rooms { get; }
    public IReservationRepository Reservations { get; }
    public IBillRepository Bills { get; }
    public IPaymentRepository Payments { get; }
    public IOrderRepository Orders { get; }
    public IMaintenanceRequestRepository MaintenanceRequests { get; }
    public INotificationRepository Notifications { get; }
    public IAuditLogRepository AuditLogs { get; }
    public IUserRepository Users { get; }
    public IRoomTypeRepository RoomTypes { get; }

    public async Task<int> SaveChangesAsync()
    {
        // By default, save changes using the DbContext's built-in audit functionality
        // Note: For background systems or anonymous requests, we use system-level audit info
        return await _context.SaveWithAuditSystemAsync();
    }

    public async Task BeginTransactionAsync()
    {
        _transaction = await _context.Database.BeginTransactionAsync();
    }

    public async Task CommitTransactionAsync()
    {
        if (_transaction != null)
        {
            await _transaction.CommitAsync();
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public async Task RollbackTransactionAsync()
    {
        if (_transaction != null)
        {
            await _transaction.RollbackAsync();
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public void Dispose()
    {
        _context.Dispose();
        _transaction?.Dispose();
        GC.SuppressFinalize(this);
    }
}

public static class DbContextExtensions
{
    public static async Task<int> SaveWithAuditSystemAsync(this HotelOSDbContext context)
    {
        // Wrapper for saving changes without an active HTTP context user (e.g. system background operations)
        return await context.SaveChangesWithAuditAsync(null, "System-Local");
    }
}
