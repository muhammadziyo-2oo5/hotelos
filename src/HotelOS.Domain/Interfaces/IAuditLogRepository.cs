using HotelOS.Domain.Entities;

namespace HotelOS.Domain.Interfaces;

public interface IAuditLogRepository : IRepository<AuditLog>
{
    Task<IEnumerable<AuditLog>> GetByEntityAsync(string entityName, string entityId);

    Task<IEnumerable<AuditLog>> GetByUserAsync(Guid userId);

    Task<IEnumerable<AuditLog>> GetByDateRangeAsync(DateTime from, DateTime to);
}
