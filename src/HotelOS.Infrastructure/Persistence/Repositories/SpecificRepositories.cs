using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace HotelOS.Infrastructure.Persistence.Repositories;

public class UserRepository : Repository<User>, IUserRepository
{
    public UserRepository(HotelOSDbContext context) : base(context) { }

    public async Task<User?> GetByUsernameAsync(string username)
    {
        return await DbSet
            .FirstOrDefaultAsync(u => u.Username.ToLower() == username.ToLower());
    }

    public async Task<User?> GetByEmailAsync(string email)
    {
        return await DbSet
            .FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());
    }

    public async Task<IEnumerable<User>> GetByRoleAsync(UserRole role)
    {
        return await DbSet
            .Where(u => u.Role == role)
            .ToListAsync();
    }
}

public class GuestRepository : Repository<Guest>, IGuestRepository
{
    public GuestRepository(HotelOSDbContext context) : base(context) { }

    public async Task<IEnumerable<Guest>> SearchAsync(string searchTerm)
    {
        var term = searchTerm.ToLower();
        return await DbSet
            .Where(g => g.FirstName.ToLower().Contains(term) ||
                        g.LastName.ToLower().Contains(term) ||
                        g.Email.ToLower().Contains(term) ||
                        g.Phone.Contains(term) ||
                        g.IdNumber.Contains(term))
            .ToListAsync();
    }

    public async Task<Guest?> GetGuestWithReservationsAsync(Guid guestId)
    {
        return await DbSet
            .Include(g => g.Reservations)
                .ThenInclude(r => r.Room)
            .FirstOrDefaultAsync(g => g.Id == guestId);
    }

    public async Task<Guest?> GetGuestHistoryAsync(Guid guestId)
    {
        return await GetGuestWithReservationsAsync(guestId);
    }
}

public class RoomRepository : Repository<Room>, IRoomRepository
{
    public RoomRepository(HotelOSDbContext context) : base(context) { }

    // Override to always include RoomType navigation property
    public new async Task<IEnumerable<Room>> GetAllAsync()
    {
        return await DbSet.Include(r => r.RoomType).ToListAsync();
    }

    public new async Task<Room?> GetByIdAsync(Guid id)
    {
        return await DbSet.Include(r => r.RoomType).FirstOrDefaultAsync(r => r.Id == id);
    }

    public async Task<IEnumerable<Room>> GetAvailableRoomsAsync(DateTime checkIn, DateTime checkOut, RoomType? type)
    {
        // 1. Get all booked room IDs for the period
        var bookedRoomIds = await Context.Reservations
            .Where(r => r.Status != ReservationStatus.Cancelled &&
                        r.Status != ReservationStatus.NoShow &&
                        r.RoomId.HasValue &&
                        r.CheckInDate < checkOut &&
                        r.CheckOutDate > checkIn)
            .Select(r => r.RoomId!.Value)
            .ToListAsync();

        // 2. Query available rooms
        var query = DbSet
            .Include(r => r.RoomType)
            .Where(r => r.IsActive && !bookedRoomIds.Contains(r.Id));

        if (type.HasValue)
        {
            var typeName = type.Value.ToString().ToLower();
            query = query.Where(r => r.RoomType.Name.ToLower() == typeName);
        }

        return await query.ToListAsync();
    }

    public async Task<Room?> GetRoomByNumberAsync(string roomNumber)
    {
        return await DbSet
            .Include(r => r.RoomType)
            .FirstOrDefaultAsync(r => r.RoomNumber == roomNumber);
    }

    public async Task<IEnumerable<Room>> GetRoomsByStatusAsync(RoomStatus status)
    {
        return await DbSet
            .Include(r => r.RoomType)
            .Where(r => r.Status == status)
            .ToListAsync();
    }

    public async Task<IEnumerable<Room>> GetRoomsByFloorAsync(int floor)
    {
        return await DbSet
            .Include(r => r.RoomType)
            .Where(r => r.Floor == floor)
            .ToListAsync();
    }
}

public class RoomTypeRepository : Repository<RoomTypeEntity>, IRoomTypeRepository
{
    public RoomTypeRepository(HotelOSDbContext context) : base(context) { }

    public async Task<RoomTypeEntity?> GetByNameAsync(string name)
    {
        return await DbSet
            .FirstOrDefaultAsync(rt => rt.Name.ToLower() == name.ToLower());
    }
}

public class ReservationRepository : Repository<Reservation>, IReservationRepository
{
    public ReservationRepository(HotelOSDbContext context) : base(context) { }

    public async Task<IEnumerable<Reservation>> GetActiveReservationsAsync()
    {
        return await DbSet
            .Include(r => r.Guest)
            .Include(r => r.Room)
            .Where(r => r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.CheckedIn)
            .ToListAsync();
    }

    public async Task<IEnumerable<Reservation>> GetReservationsByGuestAsync(Guid guestId)
    {
        return await DbSet
            .Include(r => r.Room)
            .Where(r => r.GuestId == guestId)
            .ToListAsync();
    }

    public async Task<IEnumerable<Reservation>> GetReservationsByDateRangeAsync(DateTime from, DateTime to)
    {
        return await DbSet
            .Include(r => r.Guest)
            .Include(r => r.Room)
            .Where(r => r.CheckInDate >= from && r.CheckInDate <= to)
            .ToListAsync();
    }

    public async Task<Reservation?> GetReservationWithDetailsAsync(Guid reservationId)
    {
        return await DbSet
            .Include(r => r.Guest)
            .Include(r => r.Room)
                .ThenInclude(room => room!.RoomType)
            .FirstOrDefaultAsync(r => r.Id == reservationId);
    }

    public async Task<bool> CheckRoomAvailabilityAsync(Guid roomId, DateTime checkIn, DateTime checkOut)
    {
        var hasConflict = await DbSet
            .AnyAsync(r => r.RoomId == roomId &&
                           r.Status != ReservationStatus.Cancelled &&
                           r.Status != ReservationStatus.NoShow &&
                           r.CheckInDate < checkOut &&
                           r.CheckOutDate > checkIn);
        return !hasConflict;
    }
}

public class BillRepository : Repository<Bill>, IBillRepository
{
    public BillRepository(HotelOSDbContext context) : base(context) { }

    public async Task<Bill?> GetBillByReservationAsync(Guid reservationId)
    {
        return await DbSet
            .Include(b => b.Guest)
            .Include(b => b.Items)
            .FirstOrDefaultAsync(b => b.ReservationId == reservationId);
    }

    public async Task<Bill?> GetBillWithDetailsAsync(Guid billId)
    {
        return await DbSet
            .Include(b => b.Guest)
            .Include(b => b.Items)
            .Include(b => b.Payments)
            .FirstOrDefaultAsync(b => b.Id == billId);
    }

    public async Task<IEnumerable<Bill>> GetUnpaidBillsAsync()
    {
        return await DbSet
            .Include(b => b.Guest)
            .Where(b => !b.IsPaid)
            .ToListAsync();
    }
}

public class PaymentRepository : Repository<Payment>, IPaymentRepository
{
    public PaymentRepository(HotelOSDbContext context) : base(context) { }

    public async Task<IEnumerable<Payment>> GetPaymentsByBillAsync(Guid billId)
    {
        return await DbSet
            .Where(p => p.BillId == billId)
            .ToListAsync();
    }

    public async Task<IEnumerable<Payment>> GetPaymentHistoryAsync(DateTime from, DateTime to)
    {
        return await DbSet
            .Where(p => p.PaidAt >= from && p.PaidAt <= to)
            .ToListAsync();
    }
}

public class OrderRepository : Repository<Order>, IOrderRepository
{
    public OrderRepository(HotelOSDbContext context) : base(context) { }

    public async Task<IEnumerable<Order>> GetActiveOrdersAsync()
    {
        return await DbSet
            .Include(o => o.Guest)
            .Include(o => o.Room)
            .Include(o => o.Items)
            .Where(o => o.Status != OrderStatus.Delivered)
            .ToListAsync();
    }

    public async Task<IEnumerable<Order>> GetOrdersByRoomAsync(Guid roomId)
    {
        return await DbSet
            .Include(o => o.Guest)
            .Include(o => o.Items)
            .Where(o => o.RoomId == roomId)
            .ToListAsync();
    }

    public async Task<IEnumerable<Order>> GetOrdersByStatusAsync(OrderStatus status)
    {
        return await DbSet
            .Include(o => o.Guest)
            .Include(o => o.Room)
            .Include(o => o.Items)
            .Where(o => o.Status == status)
            .ToListAsync();
    }

    public async Task<Order?> GetOrderWithDetailsAsync(Guid orderId)
    {
        return await DbSet
            .Include(o => o.Guest)
            .Include(o => o.Room)
            .Include(o => o.Items)
            .Include(o => o.AssignedTo)
            .FirstOrDefaultAsync(o => o.Id == orderId);
    }

    public async Task<IEnumerable<Order>> GetOrdersByGuestAsync(Guid guestId)
    {
        return await DbSet
            .Include(o => o.Room)
            .Include(o => o.Items)
            .Where(o => o.GuestId == guestId)
            .ToListAsync();
    }
}

public class MaintenanceRequestRepository : Repository<MaintenanceRequest>, IMaintenanceRequestRepository
{
    public MaintenanceRequestRepository(HotelOSDbContext context) : base(context) { }

    public async Task<IEnumerable<MaintenanceRequest>> GetActiveRequestsAsync()
    {
        return await DbSet
            .Include(m => m.Room)
            .Include(m => m.AssignedTo)
            .Where(m => m.Status != MaintenanceStatus.Resolved)
            .ToListAsync();
    }

    public async Task<IEnumerable<MaintenanceRequest>> GetRequestsByPriorityAsync(MaintenancePriority priority)
    {
        return await DbSet
            .Include(m => m.Room)
            .Include(m => m.AssignedTo)
            .Where(m => m.Priority == priority)
            .ToListAsync();
    }

    public async Task<IEnumerable<MaintenanceRequest>> GetRequestsByRoomAsync(Guid roomId)
    {
        return await DbSet
            .Include(m => m.AssignedTo)
            .Where(m => m.RoomId == roomId)
            .ToListAsync();
    }

    public async Task<IEnumerable<MaintenanceRequest>> GetRequestsByStaffAsync(Guid staffId)
    {
        return await DbSet
            .Include(m => m.Room)
            .Where(m => m.AssignedToId == staffId)
            .ToListAsync();
    }
}

public class NotificationRepository : Repository<Notification>, INotificationRepository
{
    public NotificationRepository(HotelOSDbContext context) : base(context) { }

    public async Task<IEnumerable<Notification>> GetUnreadByUserAsync(Guid userId)
    {
        return await DbSet
            .Where(n => n.UserId == userId && !n.IsRead)
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync();
    }

    public async Task<IEnumerable<Notification>> GetByUserAsync(Guid userId)
    {
        return await DbSet
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync();
    }

    public async Task MarkAsReadAsync(Guid notificationId)
    {
        var notification = await DbSet.FindAsync(notificationId);
        if (notification != null)
        {
            notification.IsRead = true;
            notification.ReadAt = DateTime.UtcNow;
            Context.Entry(notification).State = EntityState.Modified;
        }
    }
}

public class AuditLogRepository : Repository<AuditLog>, IAuditLogRepository
{
    public AuditLogRepository(HotelOSDbContext context) : base(context) { }

    public async Task<IEnumerable<AuditLog>> GetByEntityAsync(string entityName, string entityId)
    {
        return await DbSet
            .Include(a => a.User)
            .Where(a => a.EntityName == entityName && a.EntityId == entityId)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();
    }

    public async Task<IEnumerable<AuditLog>> GetByUserAsync(Guid userId)
    {
        return await DbSet
            .Include(a => a.User)
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();
    }

    public async Task<IEnumerable<AuditLog>> GetByDateRangeAsync(DateTime from, DateTime to)
    {
        return await DbSet
            .Include(a => a.User)
            .Where(a => a.CreatedAt >= from && a.CreatedAt <= to)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();
    }
}
