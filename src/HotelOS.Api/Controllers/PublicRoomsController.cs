using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HotelOS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PublicRoomsController : ControllerBase
{
    private readonly IRoomService _roomService;
    private readonly IGuestService _guestService;
    private readonly IReservationService _reservationService;
    private readonly IBillingService _billingService;
    private readonly IPaymentService _paymentService;
    private readonly IUnitOfWork _unitOfWork;

    public PublicRoomsController(
        IRoomService roomService, 
        IGuestService guestService,
        IReservationService reservationService,
        IBillingService billingService,
        IPaymentService paymentService,
        IUnitOfWork unitOfWork)
    {
        _roomService = roomService;
        _guestService = guestService;
        _reservationService = reservationService;
        _billingService = billingService;
        _paymentService = paymentService;
        _unitOfWork = unitOfWork;
    }

    [HttpGet("rooms")]
    [AllowAnonymous]
    public async Task<IActionResult> GetRooms()
    {
        var rooms = await _roomService.GetAllAsync();
        // Return only Active & Available or Clean rooms to guest portal
        var activeAvailable = rooms.Where(r => r.IsActive && (r.Status == RoomStatus.Available || r.Status == RoomStatus.Clean));
        return Ok(activeAvailable);
    }

    [HttpGet("my-bookings")]
    [Authorize]
    public async Task<IActionResult> GetMyBookings()
    {
        var username = User.Identity?.Name;
        if (string.IsNullOrEmpty(username)) return Unauthorized();

        var user = await _unitOfWork.Users.GetByUsernameAsync(username);
        if (user == null) return NotFound(new { message = "User not found." });

        var term = user.Email.ToLower();
        var existingGuests = await _guestService.SearchAsync(term);
        var guest = existingGuests.FirstOrDefault(g => g.Email.ToLower() == term);
        if (guest == null)
        {
            return Ok(new List<object>());
        }

        var reservations = await _unitOfWork.Reservations.GetReservationsByGuestAsync(guest.Id);
        
        var result = new List<object>();
        foreach (var r in reservations)
        {
            var bill = await _unitOfWork.Bills.GetBillByReservationAsync(r.Id);
            result.Add(new {
                r.Id,
                r.GuestId,
                r.RoomId,
                RoomNumber = r.Room?.RoomNumber ?? "Pending Assignment",
                GuestFullName = $"{guest.FirstName} {guest.LastName}",
                RoomTypeName = r.Room?.RoomType?.Name ?? r.RoomType.ToString(),
                CheckInDate = r.CheckInDate,
                CheckOutDate = r.CheckOutDate,
                ActualCheckIn = r.ActualCheckIn,
                ActualCheckOut = r.ActualCheckOut,
                Status = r.Status.ToString(),
                r.NumberOfGuests,
                r.SpecialRequests,
                r.TotalAmount,
                r.CreatedAt,
                billId = bill?.Id,
                isPaid = bill?.IsPaid ?? false
            });
        }

        return Ok(result);
    }

    [HttpPost("book")]
    [AllowAnonymous]
    public async Task<IActionResult> BookRoom([FromBody] PublicBookingRequest request)
    {
        // Explicitly set DateTimeKind to Utc to satisfy PostgreSQL timestamp requirements
        var checkInUtc = DateTime.SpecifyKind(request.CheckInDate.Date, DateTimeKind.Utc);
        var checkOutUtc = DateTime.SpecifyKind(request.CheckOutDate.Date, DateTimeKind.Utc);

        // 1. Create or Find Guest account from request email
        var term = request.Email.ToLower();
        var existingGuests = await _guestService.SearchAsync(term);
        var guest = existingGuests.FirstOrDefault(g => g.Email.ToLower() == term);

        if (guest == null)
        {
            guest = await _guestService.CreateAsync(new CreateGuestRequest(
                request.FirstName,
                request.LastName,
                request.Email,
                request.Phone ?? "+998900000000",
                "Guest Portal",
                "Tashkent",
                "Uzbekistan",
                "AA" + new Random().Next(1000000, 9999999),
                "Passport",
                DateTime.UtcNow.AddYears(-25),
                false,
                "Registered via Guest portal booking."
            ));
        }

        // 2. Resolve room details for pricing
        var room = await _roomService.GetByIdAsync(request.RoomId);
        if (room == null || !room.IsActive || (room.Status != RoomStatus.Available && room.Status != RoomStatus.Clean && room.Status != RoomStatus.Reserved))
        {
            return BadRequest(new { message = "Selected room is not available for booking." });
        }

        var nights = (int)(checkOutUtc - checkInUtc).TotalDays;
        if (nights <= 0) nights = 1;
        var totalAmount = room.PricePerNight * nights;

        // Parse RoomType enum from room type name
        if (!Enum.TryParse<RoomType>(room.RoomTypeName, out var preferredType))
        {
            preferredType = RoomType.Single;
        }

        // 3. Create Reservation
        var resDto = await _reservationService.CreateAsync(new CreateReservationRequest(
            guest.Id,
            room.Id,
            checkInUtc,
            checkOutUtc,
            request.NumberOfGuests,
            request.SpecialRequests ?? "Self booked from Guest portal.",
            totalAmount,
            room.Floor,
            room.HasElevatorAccess,
            preferredType
        ));

        // 4. Create a Bill directly (don't rely on CheckIn which hasn't happened yet)
        var taxAmount = totalAmount * 0.10m;
        var finalAmount = totalAmount + taxAmount;

        var bill = new HotelOS.Domain.Entities.Bill
        {
            ReservationId = resDto.Id,
            GuestId = guest.Id,
            TotalAmount = totalAmount,
            TaxAmount = taxAmount,
            FinalAmount = finalAmount,
            IsPaid = false
        };

        // Add room charge line item
        bill.Items.Add(new HotelOS.Domain.Entities.BillItem
        {
            BillId = bill.Id,
            Description = $"Room Charge ({nights} Nights x ${room.PricePerNight})",
            ItemType = BillItemType.RoomCharge,
            Quantity = nights,
            UnitPrice = room.PricePerNight,
            TotalPrice = totalAmount,
            ServiceDate = DateTime.UtcNow
        });

        await _unitOfWork.Bills.AddAsync(bill);
        await _unitOfWork.SaveChangesAsync();

        return Ok(new {
            reservationId = resDto.Id,
            billId = bill.Id,
            guestId = guest.Id,
            totalAmount = bill.FinalAmount,
            roomNumber = room.RoomNumber
        });
    }

    [HttpPost("pay/{billId:guid}")]
    [AllowAnonymous]
    public async Task<IActionResult> PayBooking(Guid billId, [FromBody] PublicPaymentRequest request)
    {
        try
        {
            var bill = await _billingService.GetBillByIdAsync(billId);
            if (bill == null) return NotFound(new { message = "Bill details not found." });

            // Process Payment directly in full amount
            var payment = await _paymentService.ProcessPaymentAsync(billId, new ProcessPaymentRequest(
                bill.FinalAmount,
                PaymentMethod.Card,
                request.CardNumber,
                "Card payment completed via customer portal."
            ));

            // After payment, mark the room as Occupied and reservation as CheckedIn
            var reservation = await _reservationService.GetByIdAsync(bill.ReservationId);
            if (reservation != null && reservation.RoomId.HasValue)
            {
                // Update room status to Occupied
                await _roomService.UpdateRoomStatusAsync(reservation.RoomId.Value, RoomStatus.Occupied);
                
                // Update reservation status to CheckedIn
                var resEntity = await _unitOfWork.Reservations.GetByIdAsync(bill.ReservationId);
                if (resEntity != null)
                {
                    resEntity.Status = ReservationStatus.CheckedIn;
                    resEntity.ActualCheckIn = DateTime.UtcNow;
                    resEntity.UpdatedAt = DateTime.UtcNow;
                    _unitOfWork.Reservations.Update(resEntity);
                    await _unitOfWork.SaveChangesAsync();
                }
            }

            return Ok(new {
                success = true,
                paymentId = payment.Id,
                message = "Payment successful! Room status changed to Occupied."
            });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("cancel/{id:guid}")]
    [Authorize]
    public async Task<IActionResult> CancelBooking(Guid id)
    {
        var username = User.Identity?.Name;
        if (string.IsNullOrEmpty(username)) return Unauthorized();

        var user = await _unitOfWork.Users.GetByUsernameAsync(username);
        if (user == null) return NotFound(new { message = "User not found." });

        var reservation = await _unitOfWork.Reservations.GetByIdAsync(id);
        if (reservation == null) return NotFound(new { message = "Booking not found." });

        // Verify the booking belongs to the current user (guest)
        var term = user.Email.ToLower();
        var existingGuests = await _guestService.SearchAsync(term);
        var guest = existingGuests.FirstOrDefault(g => g.Email.ToLower() == term);
        if (guest == null || reservation.GuestId != guest.Id)
        {
            return Forbid();
        }

        // Cancel reservation
        var result = await _reservationService.CancelAsync(id);
        if (!result) return BadRequest(new { message = "Could not cancel booking." });

        return Ok(new { success = true, message = "Booking cancelled successfully." });
    }

    [HttpPost("checkout/{id:guid}")]
    [Authorize]
    public async Task<IActionResult> CheckoutBooking(Guid id)
    {
        var username = User.Identity?.Name;
        if (string.IsNullOrEmpty(username)) return Unauthorized();

        var user = await _unitOfWork.Users.GetByUsernameAsync(username);
        if (user == null) return NotFound(new { message = "User not found." });

        var reservation = await _unitOfWork.Reservations.GetByIdAsync(id);
        if (reservation == null) return NotFound(new { message = "Booking not found." });

        // Verify the booking belongs to the current user (guest)
        var term = user.Email.ToLower();
        var existingGuests = await _guestService.SearchAsync(term);
        var guest = existingGuests.FirstOrDefault(g => g.Email.ToLower() == term);
        if (guest == null || reservation.GuestId != guest.Id)
        {
            return Forbid();
        }

        // Perform check-out
        try
        {
            var result = await _reservationService.CheckOutAsync(id);
            return Ok(new { success = true, message = "Checked out successfully." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("reset-rooms")]
    [AllowAnonymous]
    public async Task<IActionResult> ResetAllRoomsToAvailable()
    {
        var rooms = await _unitOfWork.Rooms.GetAllAsync();
        foreach (var room in rooms)
        {
            room.Status = RoomStatus.Available;
            room.UpdatedAt = DateTime.UtcNow;
            _unitOfWork.Rooms.Update(room);
        }
        await _unitOfWork.SaveChangesAsync();
        return Ok(new { success = true, message = "All rooms successfully reset to Available status." });
    }
}

public record PublicBookingRequest(
    string FirstName,
    string LastName,
    string Email,
    string? Phone,
    Guid RoomId,
    DateTime CheckInDate,
    DateTime CheckOutDate,
    int NumberOfGuests,
    string? SpecialRequests
);

public record PublicPaymentRequest(
    string CardHolderName,
    string CardNumber,
    string ExpiryDate,
    string Cvv
);
