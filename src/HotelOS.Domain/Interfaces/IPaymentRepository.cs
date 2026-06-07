using HotelOS.Domain.Entities;

namespace HotelOS.Domain.Interfaces;

public interface IPaymentRepository : IRepository<Payment>
{
    Task<IEnumerable<Payment>> GetPaymentsByBillAsync(Guid billId);

    Task<IEnumerable<Payment>> GetPaymentHistoryAsync(DateTime from, DateTime to);
}
