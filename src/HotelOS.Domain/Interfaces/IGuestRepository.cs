using HotelOS.Domain.Entities;

namespace HotelOS.Domain.Interfaces;

public interface IGuestRepository : IRepository<Guest>
{
    Task<IEnumerable<Guest>> SearchAsync(string searchTerm);

    Task<Guest?> GetGuestWithReservationsAsync(Guid guestId);

    Task<Guest?> GetGuestHistoryAsync(Guid guestId);
}
