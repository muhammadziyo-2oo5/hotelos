using HotelOS.Domain.Entities;

namespace HotelOS.Domain.Interfaces;

public interface IReservationRepository : IRepository<Reservation>
{
    Task<IEnumerable<Reservation>> GetActiveReservationsAsync();

    Task<IEnumerable<Reservation>> GetReservationsByGuestAsync(Guid guestId);

    Task<IEnumerable<Reservation>> GetReservationsByDateRangeAsync(DateTime from, DateTime to);

    Task<Reservation?> GetReservationWithDetailsAsync(Guid reservationId);

    Task<bool> CheckRoomAvailabilityAsync(Guid roomId, DateTime checkIn, DateTime checkOut);
}
