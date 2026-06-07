using HotelOS.Application.DTOs;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IHousekeepingService
{
    Task<IEnumerable<HousekeepingTaskDto>> GetCleaningQueueAsync();
    Task<RoomDto> StartCleaningAsync(Guid roomId);
    Task<RoomDto> CompleteCleaningAsync(Guid roomId);
    Task<RoomDto> PutInMaintenanceAsync(Guid roomId);
}

public class HousekeepingService : IHousekeepingService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly INotificationService _notificationService;

    public HousekeepingService(IUnitOfWork unitOfWork, INotificationService notificationService)
    {
        _unitOfWork = unitOfWork;
        _notificationService = notificationService;
    }

    public async Task<IEnumerable<HousekeepingTaskDto>> GetCleaningQueueAsync()
    {
        var dirtyRooms = await _unitOfWork.Rooms.GetRoomsByStatusAsync(RoomStatus.Dirty);
        var cleaningRooms = await _unitOfWork.Rooms.GetRoomsByStatusAsync(RoomStatus.Cleaning);
        
        var queue = dirtyRooms.Concat(cleaningRooms);
        return queue.Select(r => new HousekeepingTaskDto(
            r.Id, r.Id, r.RoomNumber, r.Floor, r.Status, r.LastCleanedAt
        ));
    }

    public async Task<RoomDto> StartCleaningAsync(Guid roomId)
    {
        var room = await _unitOfWork.Rooms.GetByIdAsync(roomId);
        if (room == null) throw new KeyNotFoundException($"Room with ID {roomId} not found.");

        if (room.Status != RoomStatus.Dirty)
        {
            throw new InvalidOperationException("Only dirty rooms can be put into Cleaning status.");
        }

        room.Status = RoomStatus.Cleaning;
        room.UpdatedAt = DateTime.UtcNow;
        _unitOfWork.Rooms.Update(room);
        await _unitOfWork.SaveChangesAsync();

        return new RoomDto(
            room.Id, room.RoomNumber, room.Floor, room.RoomTypeId, room.RoomType?.Name ?? "Unknown", room.Status, room.IsActive, room.PricePerNight, room.Description, room.MaxOccupancy, room.HasElevatorAccess, room.LastCleanedAt, room.CleanedAt
        );
    }

    public async Task<RoomDto> CompleteCleaningAsync(Guid roomId)
    {
        var room = await _unitOfWork.Rooms.GetByIdAsync(roomId);
        if (room == null) throw new KeyNotFoundException($"Room with ID {roomId} not found.");

        if (room.Status != RoomStatus.Cleaning && room.Status != RoomStatus.Dirty)
        {
            throw new InvalidOperationException("Room must be in Cleaning or Dirty status to complete cleaning.");
        }

        room.Status = RoomStatus.Clean;
        room.CleanedAt = DateTime.UtcNow;
        room.LastCleanedAt = DateTime.UtcNow;
        room.UpdatedAt = DateTime.UtcNow;
        _unitOfWork.Rooms.Update(room);
        await _unitOfWork.SaveChangesAsync();

        await _notificationService.SendSystemNotificationAsync(
            "Cleaning Completed",
            $"Room {room.RoomNumber} has been cleaned and is ready for guests.",
            NotificationType.CleaningCompleted
        );

        return new RoomDto(
            room.Id, room.RoomNumber, room.Floor, room.RoomTypeId, room.RoomType?.Name ?? "Unknown", room.Status, room.IsActive, room.PricePerNight, room.Description, room.MaxOccupancy, room.HasElevatorAccess, room.LastCleanedAt, room.CleanedAt
        );
    }

    public async Task<RoomDto> PutInMaintenanceAsync(Guid roomId)
    {
        var room = await _unitOfWork.Rooms.GetByIdAsync(roomId);
        if (room == null) throw new KeyNotFoundException($"Room with ID {roomId} not found.");

        room.Status = RoomStatus.Maintenance;
        room.UpdatedAt = DateTime.UtcNow;
        _unitOfWork.Rooms.Update(room);
        await _unitOfWork.SaveChangesAsync();

        return new RoomDto(
            room.Id, room.RoomNumber, room.Floor, room.RoomTypeId, room.RoomType?.Name ?? "Unknown", room.Status, room.IsActive, room.PricePerNight, room.Description, room.MaxOccupancy, room.HasElevatorAccess, room.LastCleanedAt, room.CleanedAt
        );
    }
}
