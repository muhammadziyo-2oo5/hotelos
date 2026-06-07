using HotelOS.Domain.Entities;

namespace HotelOS.Domain.Interfaces;

public interface IBillRepository : IRepository<Bill>
{
    Task<Bill?> GetBillByReservationAsync(Guid reservationId);

    Task<Bill?> GetBillWithDetailsAsync(Guid billId);

    Task<IEnumerable<Bill>> GetUnpaidBillsAsync();
}
