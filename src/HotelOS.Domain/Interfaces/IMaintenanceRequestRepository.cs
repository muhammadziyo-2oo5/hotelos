using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Interfaces;

public interface IMaintenanceRequestRepository : IRepository<MaintenanceRequest>
{
    Task<IEnumerable<MaintenanceRequest>> GetActiveRequestsAsync();

    Task<IEnumerable<MaintenanceRequest>> GetRequestsByPriorityAsync(MaintenancePriority priority);

    Task<IEnumerable<MaintenanceRequest>> GetRequestsByRoomAsync(Guid roomId);

    Task<IEnumerable<MaintenanceRequest>> GetRequestsByStaffAsync(Guid staffId);
}
