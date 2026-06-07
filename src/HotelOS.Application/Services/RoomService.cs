using HotelOS.Application.DTOs;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IRoomService
{
    // Rooms
    Task<RoomDto> GetByIdAsync(Guid id);
    Task<IEnumerable<RoomDto>> GetAllAsync();
    Task<IEnumerable<RoomDto>> GetByStatusAsync(RoomStatus status);
    Task<IEnumerable<RoomDto>> GetAvailableRoomsAsync(DateTime checkIn, DateTime checkOut, RoomType? type);
    Task<RoomDto> CreateRoomAsync(CreateRoomRequest request);
    Task<RoomDto> UpdateRoomAsync(Guid id, UpdateRoomRequest request);
    Task<bool> UpdateRoomStatusAsync(Guid id, RoomStatus status);

    // Room Types
    Task<RoomTypeDto> GetRoomTypeByIdAsync(Guid id);
    Task<IEnumerable<RoomTypeDto>> GetAllRoomTypesAsync();
    Task<RoomTypeDto> CreateRoomTypeAsync(CreateRoomTypeRequest request);
}

public class RoomService : IRoomService
{
    private readonly IUnitOfWork _unitOfWork;

    public RoomService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<RoomDto> GetByIdAsync(Guid id)
    {
        var room = await _unitOfWork.Rooms.GetByIdAsync(id);
        if (room == null) throw new KeyNotFoundException($"Room with ID {id} not found.");
        return MapToDto(room);
    }

    public async Task<IEnumerable<RoomDto>> GetAllAsync()
    {
        var rooms = await _unitOfWork.Rooms.GetAllAsync();
        return rooms.Select(MapToDto);
    }

    public async Task<IEnumerable<RoomDto>> GetByStatusAsync(RoomStatus status)
    {
        var rooms = await _unitOfWork.Rooms.GetRoomsByStatusAsync(status);
        return rooms.Select(MapToDto);
    }

    public async Task<IEnumerable<RoomDto>> GetAvailableRoomsAsync(DateTime checkIn, DateTime checkOut, RoomType? type)
    {
        var rooms = await _unitOfWork.Rooms.GetAvailableRoomsAsync(checkIn, checkOut, type);
        return rooms.Select(MapToDto);
    }

    public async Task<RoomDto> CreateRoomAsync(CreateRoomRequest request)
    {
        var roomType = await _unitOfWork.RoomTypes.GetByIdAsync(request.RoomTypeId);
        if (roomType == null) throw new KeyNotFoundException($"RoomType with ID {request.RoomTypeId} not found.");

        var existingRoom = await _unitOfWork.Rooms.GetRoomByNumberAsync(request.RoomNumber);
        if (existingRoom != null) throw new InvalidOperationException($"Room with number {request.RoomNumber} already exists.");

        var room = new Room
        {
            RoomNumber = request.RoomNumber,
            Floor = request.Floor,
            RoomTypeId = request.RoomTypeId,
            PricePerNight = request.PricePerNight,
            Description = request.Description,
            MaxOccupancy = request.MaxOccupancy,
            HasElevatorAccess = request.HasElevatorAccess,
            Status = RoomStatus.Available,
            IsActive = true
        };

        await _unitOfWork.Rooms.AddAsync(room);
        await _unitOfWork.SaveChangesAsync();

        room.RoomType = roomType; // Attach navigation property
        return MapToDto(room);
    }

    public async Task<RoomDto> UpdateRoomAsync(Guid id, UpdateRoomRequest request)
    {
        var room = await _unitOfWork.Rooms.GetByIdAsync(id);
        if (room == null) throw new KeyNotFoundException($"Room with ID {id} not found.");

        var roomType = await _unitOfWork.RoomTypes.GetByIdAsync(request.RoomTypeId);
        if (roomType == null) throw new KeyNotFoundException($"RoomType with ID {request.RoomTypeId} not found.");

        var existingRoom = await _unitOfWork.Rooms.GetRoomByNumberAsync(request.RoomNumber);
        if (existingRoom != null && existingRoom.Id != id)
        {
            throw new InvalidOperationException($"Room with number {request.RoomNumber} already exists.");
        }

        room.RoomNumber = request.RoomNumber;
        room.Floor = request.Floor;
        room.RoomTypeId = request.RoomTypeId;
        room.PricePerNight = request.PricePerNight;
        room.Description = request.Description;
        room.MaxOccupancy = request.MaxOccupancy;
        room.HasElevatorAccess = request.HasElevatorAccess;
        room.Status = request.Status;
        room.IsActive = request.IsActive;
        room.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.Rooms.Update(room);
        await _unitOfWork.SaveChangesAsync();

        room.RoomType = roomType;
        return MapToDto(room);
    }

    public async Task<bool> UpdateRoomStatusAsync(Guid id, RoomStatus status)
    {
        var room = await _unitOfWork.Rooms.GetByIdAsync(id);
        if (room == null) return false;

        room.Status = status;
        if (status == RoomStatus.Clean)
        {
            room.CleanedAt = DateTime.UtcNow;
            room.LastCleanedAt = DateTime.UtcNow;
        }
        room.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.Rooms.Update(room);
        await _unitOfWork.SaveChangesAsync();
        return true;
    }

    public async Task<RoomTypeDto> GetRoomTypeByIdAsync(Guid id)
    {
        var type = await _unitOfWork.RoomTypes.GetByIdAsync(id);
        if (type == null) throw new KeyNotFoundException($"RoomType with ID {id} not found.");
        return MapRoomTypeToDto(type);
    }

    public async Task<IEnumerable<RoomTypeDto>> GetAllRoomTypesAsync()
    {
        var types = await _unitOfWork.RoomTypes.GetAllAsync();
        return types.Select(MapRoomTypeToDto);
    }

    public async Task<RoomTypeDto> CreateRoomTypeAsync(CreateRoomTypeRequest request)
    {
        var type = new RoomTypeEntity
        {
            Name = request.Name,
            Description = request.Description,
            BasePrice = request.BasePrice,
            MaxOccupancy = request.MaxOccupancy,
            Amenities = request.Amenities
        };

        await _unitOfWork.RoomTypes.AddAsync(type);
        await _unitOfWork.SaveChangesAsync();
        return MapRoomTypeToDto(type);
    }

    private static RoomDto MapToDto(Room room)
    {
        return new RoomDto(
            room.Id,
            room.RoomNumber,
            room.Floor,
            room.RoomTypeId,
            room.RoomType?.Name ?? "Unknown",
            room.Status,
            room.IsActive,
            room.PricePerNight,
            room.Description,
            room.MaxOccupancy,
            room.HasElevatorAccess,
            room.LastCleanedAt,
            room.CleanedAt
        );
    }

    private static RoomTypeDto MapRoomTypeToDto(RoomTypeEntity type)
    {
        return new RoomTypeDto(
            type.Id,
            type.Name,
            type.Description,
            type.BasePrice,
            type.MaxOccupancy,
            type.Amenities
        );
    }
}
