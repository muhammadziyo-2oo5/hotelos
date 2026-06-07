using HotelOS.Application.DTOs;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IMaintenanceService
{
    Task<MaintenanceRequestDto> CreateRequestAsync(CreateMaintenanceRequest request);
    Task<MaintenanceRequestDto> AssignStaffAsync(Guid requestId, Guid staffId);
    Task<MaintenanceRequestDto> ResolveRequestAsync(Guid requestId, ResolveMaintenanceRequest request);
    Task<IEnumerable<MaintenanceRequestDto>> GetActiveRequestsQueueAsync();
    Task<IEnumerable<MaintenanceRequestDto>> GetRequestsByRoomAsync(Guid roomId);
    Task<IEnumerable<MaintenanceRequestDto>> GetRequestsByStaffAsync(Guid staffId);
    Task<MaintenanceRequestDto> GetByIdAsync(Guid id);
}

public class MaintenanceService : IMaintenanceService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly INotificationService _notificationService;

    public MaintenanceService(IUnitOfWork unitOfWork, INotificationService notificationService)
    {
        _unitOfWork = unitOfWork;
        _notificationService = notificationService;
    }

    public async Task<MaintenanceRequestDto> GetByIdAsync(Guid id)
    {
        var request = await _unitOfWork.MaintenanceRequests.GetByIdAsync(id);
        if (request == null) throw new KeyNotFoundException($"Maintenance request with ID {id} not found.");
        return MapToDto(request);
    }

    public async Task<MaintenanceRequestDto> CreateRequestAsync(CreateMaintenanceRequest request)
    {
        var room = await _unitOfWork.Rooms.GetByIdAsync(request.RoomId);
        if (room == null) throw new KeyNotFoundException($"Room with ID {request.RoomId} not found.");

        var req = new MaintenanceRequest
        {
            RoomId = request.RoomId,
            Title = request.Title,
            Description = request.Description,
            Priority = request.Priority,
            Status = MaintenanceStatus.Open
        };

        // Put room under maintenance status if Critical/High priority
        if (request.Priority == MaintenancePriority.Critical || request.Priority == MaintenancePriority.High)
        {
            room.Status = RoomStatus.Maintenance;
            _unitOfWork.Rooms.Update(room);
        }

        await _unitOfWork.MaintenanceRequests.AddAsync(req);
        await _unitOfWork.SaveChangesAsync();

        await _notificationService.SendSystemNotificationAsync(
            "New Maintenance Request",
            $"Room {room.RoomNumber} reported maintenance issue: {request.Title} (Priority: {request.Priority})",
            NotificationType.MaintenanceRequest
        );

        var details = await _unitOfWork.MaintenanceRequests.GetByIdAsync(req.Id);
        return MapToDto(details!);
    }

    public async Task<MaintenanceRequestDto> AssignStaffAsync(Guid requestId, Guid staffId)
    {
        var req = await _unitOfWork.MaintenanceRequests.GetByIdAsync(requestId);
        if (req == null) throw new KeyNotFoundException($"Maintenance request with ID {requestId} not found.");

        var staff = await _unitOfWork.Users.GetByIdAsync(staffId);
        if (staff == null || staff.Role != UserRole.MaintenanceStaff)
        {
            throw new InvalidOperationException("Assigned user must exist and have the MaintenanceStaff role.");
        }

        req.AssignedToId = staffId;
        req.Status = MaintenanceStatus.Assigned;
        req.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.MaintenanceRequests.Update(req);
        await _unitOfWork.SaveChangesAsync();

        return MapToDto(req);
    }

    public async Task<MaintenanceRequestDto> ResolveRequestAsync(Guid requestId, ResolveMaintenanceRequest request)
    {
        var req = await _unitOfWork.MaintenanceRequests.GetByIdAsync(requestId);
        if (req == null) throw new KeyNotFoundException($"Maintenance request with ID {requestId} not found.");

        req.Status = MaintenanceStatus.Resolved;
        req.ResolutionNotes = request.ResolutionNotes;
        req.ResolvedAt = DateTime.UtcNow;
        req.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.MaintenanceRequests.Update(req);

        // Put room back to Dirty so housekeeping can clean it before booking
        var room = await _unitOfWork.Rooms.GetByIdAsync(req.RoomId);
        if (room != null && room.Status == RoomStatus.Maintenance)
        {
            room.Status = RoomStatus.Dirty;
            _unitOfWork.Rooms.Update(room);
        }

        await _unitOfWork.SaveChangesAsync();

        await _notificationService.SendSystemNotificationAsync(
            "Maintenance Request Resolved",
            $"Room {room?.RoomNumber} maintenance issue '{req.Title}' resolved.",
            NotificationType.MaintenanceRequest
        );

        return MapToDto(req);
    }

    public async Task<IEnumerable<MaintenanceRequestDto>> GetActiveRequestsQueueAsync()
    {
        // Fetch all active (unresolved) requests
        var activeRequests = await _unitOfWork.MaintenanceRequests.GetActiveRequestsAsync();
        
        // Priority Queue behavior: sort by Priority (Critical = 0, High = 1, Medium = 2, Low = 3)
        // Then by older request creation date first (FIFO)
        var queue = activeRequests
            .OrderBy(r => (int)r.Priority)
            .ThenBy(r => r.CreatedAt);

        return queue.Select(MapToDto);
    }

    public async Task<IEnumerable<MaintenanceRequestDto>> GetRequestsByRoomAsync(Guid roomId)
    {
        var requests = await _unitOfWork.MaintenanceRequests.GetRequestsByRoomAsync(roomId);
        return requests.Select(MapToDto);
    }

    public async Task<IEnumerable<MaintenanceRequestDto>> GetRequestsByStaffAsync(Guid staffId)
    {
        var requests = await _unitOfWork.MaintenanceRequests.GetRequestsByStaffAsync(staffId);
        return requests.Select(MapToDto);
    }

    private static MaintenanceRequestDto MapToDto(MaintenanceRequest req)
    {
        return new MaintenanceRequestDto(
            req.Id,
            req.RoomId,
            req.Room?.RoomNumber ?? "Unknown",
            req.Title,
            req.Description,
            req.Priority,
            req.Status,
            req.AssignedToId,
            req.AssignedTo != null ? $"{req.AssignedTo.FirstName} {req.AssignedTo.LastName}" : null,
            req.ResolvedAt,
            req.ResolutionNotes,
            req.CreatedAt,
            req.UpdatedAt
        );
    }
}
