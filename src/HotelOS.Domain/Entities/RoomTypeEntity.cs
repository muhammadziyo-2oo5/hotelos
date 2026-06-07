using HotelOS.Domain.Common;

namespace HotelOS.Domain.Entities;

public class RoomTypeEntity : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    public decimal BasePrice { get; set; }

    public int MaxOccupancy { get; set; }

    public string? Amenities { get; set; }

    // Navigation properties
    public ICollection<Room> Rooms { get; set; } = new List<Room>();
}
