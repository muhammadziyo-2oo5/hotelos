using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;

namespace HotelOS.Domain.Interfaces;

public interface IRoomRepository : IRepository<Room>
{
    Task<IEnumerable<Room>> GetAvailableRoomsAsync(DateTime checkIn, DateTime checkOut, RoomType? type);

    Task<Room?> GetRoomByNumberAsync(string roomNumber);

    Task<IEnumerable<Room>> GetRoomsByStatusAsync(RoomStatus status);

    Task<IEnumerable<Room>> GetRoomsByFloorAsync(int floor);
}
