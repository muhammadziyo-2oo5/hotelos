using HotelOS.Application.DTOs;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IGuestService
{
    Task<GuestDto> GetByIdAsync(Guid id);
    Task<IEnumerable<GuestDto>> GetAllAsync();
    Task<IEnumerable<GuestDto>> SearchAsync(string searchTerm);
    Task<GuestDto> CreateAsync(CreateGuestRequest request);
    Task<GuestDto> UpdateAsync(Guid id, UpdateGuestRequest request);
    Task<bool> DeleteAsync(Guid id);
    Task<GuestHistoryDto> GetHistoryAsync(Guid id);
}

public class GuestService : IGuestService
{
    private readonly IUnitOfWork _unitOfWork;

    public GuestService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<GuestDto> GetByIdAsync(Guid id)
    {
        var guest = await _unitOfWork.Guests.GetByIdAsync(id);
        if (guest == null) throw new KeyNotFoundException($"Guest with ID {id} not found.");
        return MapToDto(guest);
    }

    public async Task<IEnumerable<GuestDto>> GetAllAsync()
    {
        var guests = await _unitOfWork.Guests.GetAllAsync();
        return guests.Select(MapToDto);
    }

    public async Task<IEnumerable<GuestDto>> SearchAsync(string searchTerm)
    {
        if (string.IsNullOrWhiteSpace(searchTerm))
        {
            return await GetAllAsync();
        }
        var guests = await _unitOfWork.Guests.SearchAsync(searchTerm);
        return guests.Select(MapToDto);
    }

    public async Task<GuestDto> CreateAsync(CreateGuestRequest request)
    {
        var guest = new Guest
        {
            FirstName = request.FirstName,
            LastName = request.LastName,
            Email = request.Email,
            Phone = request.Phone,
            Address = request.Address,
            City = request.City,
            Country = request.Country,
            IdNumber = request.IdNumber,
            IdType = request.IdType,
            DateOfBirth = request.DateOfBirth,
            VipStatus = request.VipStatus,
            Notes = request.Notes
        };

        await _unitOfWork.Guests.AddAsync(guest);
        await _unitOfWork.SaveChangesAsync();

        return MapToDto(guest);
    }

    public async Task<GuestDto> UpdateAsync(Guid id, UpdateGuestRequest request)
    {
        var guest = await _unitOfWork.Guests.GetByIdAsync(id);
        if (guest == null) throw new KeyNotFoundException($"Guest with ID {id} not found.");

        guest.FirstName = request.FirstName;
        guest.LastName = request.LastName;
        guest.Email = request.Email;
        guest.Phone = request.Phone;
        guest.Address = request.Address;
        guest.City = request.City;
        guest.Country = request.Country;
        guest.IdNumber = request.IdNumber;
        guest.IdType = request.IdType;
        guest.DateOfBirth = request.DateOfBirth;
        guest.VipStatus = request.VipStatus;
        guest.Notes = request.Notes;
        guest.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.Guests.Update(guest);
        await _unitOfWork.SaveChangesAsync();

        return MapToDto(guest);
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        var guest = await _unitOfWork.Guests.GetByIdAsync(id);
        if (guest == null) return false;

        _unitOfWork.Guests.Delete(guest);
        await _unitOfWork.SaveChangesAsync();
        return true;
    }

    public async Task<GuestHistoryDto> GetHistoryAsync(Guid id)
    {
        var guest = await _unitOfWork.Guests.GetGuestWithReservationsAsync(id);
        if (guest == null) throw new KeyNotFoundException($"Guest with ID {id} not found.");

        var reservations = guest.Reservations.Select(r => new ReservationHistoryItemDto(
            r.Id,
            r.Room?.RoomNumber ?? "Unassigned",
            r.CheckInDate,
            r.CheckOutDate,
            r.Status.ToString(),
            r.TotalAmount
        )).ToList();

        var totalSpent = guest.Reservations
            .Where(r => r.Status == Domain.Enums.ReservationStatus.CheckedOut)
            .Sum(r => r.TotalAmount);

        return new GuestHistoryDto(
            guest.Id,
            $"{guest.FirstName} {guest.LastName}",
            reservations.Count,
            totalSpent,
            reservations
        );
    }

    private static GuestDto MapToDto(Guest guest)
    {
        return new GuestDto(
            guest.Id,
            guest.FirstName,
            guest.LastName,
            guest.Email,
            guest.Phone,
            guest.Address,
            guest.City,
            guest.Country,
            guest.IdNumber,
            guest.IdType,
            guest.DateOfBirth,
            guest.VipStatus,
            guest.Notes,
            guest.CreatedAt,
            guest.UpdatedAt
        );
    }
}
