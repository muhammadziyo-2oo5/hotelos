using HotelOS.Domain.Entities;

namespace HotelOS.Domain.Interfaces;

public interface IRoomTypeRepository : IRepository<RoomTypeEntity>
{
    Task<RoomTypeEntity?> GetByNameAsync(string name);
}
