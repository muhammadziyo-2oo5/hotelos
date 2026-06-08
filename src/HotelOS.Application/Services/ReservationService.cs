using HotelOS.Application.DTOs;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IReservationService
{
    Task<ReservationDto> GetByIdAsync(Guid id);
    Task<IEnumerable<ReservationDto>> GetAllAsync();
    Task<ReservationDto> CreateAsync(CreateReservationRequest request);
    Task<ReservationDto> UpdateAsync(Guid id, UpdateReservationRequest request);
    Task<bool> CancelAsync(Guid id);
    Task<ReservationDto> CheckInAsync(Guid id, CheckInRequest request);
    Task<ReservationDto> CheckOutAsync(Guid id);
    Task<IEnumerable<RoomDto>> GetEligibleRoomsForAssignmentAsync(Guid reservationId);
}

public class ReservationService : IReservationService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly INotificationService _notificationService;

    public ReservationService(IUnitOfWork unitOfWork, INotificationService notificationService)
    {
        _unitOfWork = unitOfWork;
        _notificationService = notificationService;
    }

    public async Task<ReservationDto> GetByIdAsync(Guid id)
    {
        var res = await _unitOfWork.Reservations.GetReservationWithDetailsAsync(id);
        if (res == null) throw new KeyNotFoundException($"Reservation with ID {id} not found.");
        return MapToDto(res);
    }

    public async Task<IEnumerable<ReservationDto>> GetAllAsync()
    {
        var reservations = await _unitOfWork.Reservations.GetAllAsync();
        return reservations.Select(MapToDto);
    }

    public async Task<ReservationDto> CreateAsync(CreateReservationRequest request)
    {
        // 1. Prevent overlapping reservations (overbooking/double booking)
        if (request.RoomId.HasValue)
        {
            var isAvailable = await _unitOfWork.Reservations.CheckRoomAvailabilityAsync(request.RoomId.Value, request.CheckInDate, request.CheckOutDate);
            if (!isAvailable)
            {
                throw new InvalidOperationException("The requested room is already booked for the selected dates.");
            }
        }

        // 2. Draft the reservation
        var reservation = new Reservation
        {
            GuestId = request.GuestId,
            RoomId = request.RoomId,
            CheckInDate = request.CheckInDate,
            CheckOutDate = request.CheckOutDate,
            Status = ReservationStatus.Confirmed,
            NumberOfGuests = request.NumberOfGuests,
            SpecialRequests = request.SpecialRequests,
            TotalAmount = request.TotalAmount,
            PreferredFloor = request.PreferredFloor,
            PreferElevatorAccess = request.PreferElevatorAccess,
            RoomType = request.PreferredRoomType
        };

        // If RoomId is assigned, mark room as Reserved
        if (request.RoomId.HasValue)
        {
            var room = await _unitOfWork.Rooms.GetByIdAsync(request.RoomId.Value);
            if (room != null)
            {
                room.Status = RoomStatus.Reserved;
                _unitOfWork.Rooms.Update(room);
            }
        }

        await _unitOfWork.Reservations.AddAsync(reservation);
        await _unitOfWork.SaveChangesAsync();

        // Send alert notifications
        await _notificationService.SendSystemNotificationAsync(
            "New Reservation",
            $"Reservation created for Guest: {request.GuestId} from {request.CheckInDate:yyyy-MM-dd} to {request.CheckOutDate:yyyy-MM-dd}",
            NotificationType.CheckIn // Broad generic category
        );

        var details = await _unitOfWork.Reservations.GetReservationWithDetailsAsync(reservation.Id);
        return MapToDto(details!);
    }

    public async Task<ReservationDto> UpdateAsync(Guid id, UpdateReservationRequest request)
    {
        var reservation = await _unitOfWork.Reservations.GetByIdAsync(id);
        if (reservation == null) throw new KeyNotFoundException($"Reservation with ID {id} not found.");

        if (request.RoomId.HasValue && request.RoomId != reservation.RoomId)
        {
            var isAvailable = await _unitOfWork.Reservations.CheckRoomAvailabilityAsync(request.RoomId.Value, request.CheckInDate, request.CheckOutDate);
            if (!isAvailable)
            {
                throw new InvalidOperationException("The requested room is already booked for the selected dates.");
            }
        }

        // Revert previous room status if changing room
        if (reservation.RoomId.HasValue && reservation.RoomId != request.RoomId)
        {
            var prevRoom = await _unitOfWork.Rooms.GetByIdAsync(reservation.RoomId.Value);
            if (prevRoom != null && prevRoom.Status == RoomStatus.Reserved)
            {
                prevRoom.Status = RoomStatus.Available;
                _unitOfWork.Rooms.Update(prevRoom);
            }
        }

        reservation.RoomId = request.RoomId;
        reservation.CheckInDate = request.CheckInDate;
        reservation.CheckOutDate = request.CheckOutDate;
        reservation.Status = request.Status;
        reservation.NumberOfGuests = request.NumberOfGuests;
        reservation.SpecialRequests = request.SpecialRequests;
        reservation.TotalAmount = request.TotalAmount;
        reservation.PreferredFloor = request.PreferredFloor;
        reservation.PreferElevatorAccess = request.PreferElevatorAccess;
        reservation.RoomType = request.PreferredRoomType;
        reservation.UpdatedAt = DateTime.UtcNow;

        if (request.RoomId.HasValue)
        {
            var room = await _unitOfWork.Rooms.GetByIdAsync(request.RoomId.Value);
            if (room != null && room.Status == RoomStatus.Available)
            {
                room.Status = RoomStatus.Reserved;
                _unitOfWork.Rooms.Update(room);
            }
        }

        _unitOfWork.Reservations.Update(reservation);
        await _unitOfWork.SaveChangesAsync();

        var details = await _unitOfWork.Reservations.GetReservationWithDetailsAsync(reservation.Id);
        return MapToDto(details!);
    }

    public async Task<bool> CancelAsync(Guid id)
    {
        var reservation = await _unitOfWork.Reservations.GetByIdAsync(id);
        if (reservation == null) return false;

        var previousStatus = reservation.Status;
        reservation.Status = ReservationStatus.Cancelled;
        reservation.UpdatedAt = DateTime.UtcNow;

        if (reservation.RoomId.HasValue)
        {
            var room = await _unitOfWork.Rooms.GetByIdAsync(reservation.RoomId.Value);
            if (room != null)
            {
                if (previousStatus == ReservationStatus.CheckedIn || room.Status == RoomStatus.Occupied)
                {
                    room.Status = RoomStatus.Dirty;
                }
                else if (room.Status == RoomStatus.Reserved)
                {
                    room.Status = RoomStatus.Available;
                }
                _unitOfWork.Rooms.Update(room);
            }
        }

        _unitOfWork.Reservations.Update(reservation);
        await _unitOfWork.SaveChangesAsync();
        return true;
    }

    public async Task<ReservationDto> CheckInAsync(Guid id, CheckInRequest request)
    {
        var reservation = await _unitOfWork.Reservations.GetReservationWithDetailsAsync(id);
        if (reservation == null) throw new KeyNotFoundException($"Reservation with ID {id} not found.");

        if (reservation.Status != ReservationStatus.Confirmed && reservation.Status != ReservationStatus.Pending)
        {
            throw new InvalidOperationException("Can only check-in confirmed or pending reservations.");
        }

        Guid assignedRoomId;

        // Run room assignment algorithm if no room was assigned, or if checkin request specifies a different room
        if (request.RoomId.HasValue)
        {
            assignedRoomId = request.RoomId.Value;
        }
        else if (reservation.RoomId.HasValue)
        {
            assignedRoomId = reservation.RoomId.Value;
        }
        else
        {
            // Auto assign room using the Room Assignment Algorithm
            var eligibleRooms = await RunAutoAssignmentAlgorithmAsync(reservation);
            if (!eligibleRooms.Any())
            {
                throw new InvalidOperationException("No suitable clean rooms are available for assignment at this time.");
            }
            assignedRoomId = eligibleRooms.First().Id;
        }

        var room = await _unitOfWork.Rooms.GetByIdAsync(assignedRoomId);
        if (room == null) throw new KeyNotFoundException("Assigned room not found.");

        if (room.Status != RoomStatus.Available && room.Status != RoomStatus.Clean && room.Status != RoomStatus.Reserved)
        {
            throw new InvalidOperationException("Assigned room is currently not available for check-in (Status: " + room.Status + ").");
        }

        // Verify the room matches type
        var roomType = await _unitOfWork.RoomTypes.GetByIdAsync(room.RoomTypeId);
        if (roomType == null || !Enum.TryParse<RoomType>(roomType.Name, out var typeEnum) || typeEnum != reservation.RoomType)
        {
            throw new InvalidOperationException("Assigned room type does not match requested room type.");
        }

        // Set Room Status
        room.Status = RoomStatus.Occupied;
        _unitOfWork.Rooms.Update(room);

        // Update reservation status
        reservation.RoomId = assignedRoomId;
        reservation.Status = ReservationStatus.CheckedIn;
        reservation.ActualCheckIn = DateTime.UtcNow;
        reservation.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.Reservations.Update(reservation);

        // Auto-create an unpaid bill for the reservation
        var bill = new Bill
        {
            ReservationId = reservation.Id,
            GuestId = reservation.GuestId,
            TotalAmount = reservation.TotalAmount,
            TaxAmount = reservation.TotalAmount * 0.10m, // 10% Tax
            FinalAmount = reservation.TotalAmount * 1.10m,
            IsPaid = false
        };

        // Add initial Room Charge item
        var nights = (int)(reservation.CheckOutDate - reservation.CheckInDate).TotalDays;
        if (nights <= 0) nights = 1;
        
        var billItem = new BillItem
        {
            BillId = bill.Id,
            Description = $"Room Charge ({nights} Nights x {room.PricePerNight:C})",
            ItemType = BillItemType.RoomCharge,
            Quantity = nights,
            UnitPrice = room.PricePerNight,
            TotalPrice = room.PricePerNight * nights,
            ServiceDate = DateTime.UtcNow
        };
        bill.Items.Add(billItem);

        await _unitOfWork.Bills.AddAsync(bill);
        await _unitOfWork.SaveChangesAsync();

        await _notificationService.SendSystemNotificationAsync(
            "Guest Checked-In",
            $"Guest {reservation.Guest?.FirstName} {reservation.Guest?.LastName} checked into Room {room.RoomNumber}",
            NotificationType.CheckIn
        );

        var details = await _unitOfWork.Reservations.GetReservationWithDetailsAsync(reservation.Id);
        return MapToDto(details!);
    }

    public async Task<ReservationDto> CheckOutAsync(Guid id)
    {
        var reservation = await _unitOfWork.Reservations.GetReservationWithDetailsAsync(id);
        if (reservation == null) throw new KeyNotFoundException($"Reservation with ID {id} not found.");

        if (reservation.Status != ReservationStatus.CheckedIn)
        {
            throw new InvalidOperationException("Can only checkout guests who are currently checked-in.");
        }

        // Verify that the bill is paid in full
        var bill = await _unitOfWork.Bills.GetBillByReservationAsync(reservation.Id);
        if (bill != null && !bill.IsPaid)
        {
            throw new InvalidOperationException("Cannot checkout guest. There is an outstanding balance on the bill.");
        }

        // Mark Room as Dirty
        if (reservation.RoomId.HasValue)
        {
            var room = await _unitOfWork.Rooms.GetByIdAsync(reservation.RoomId.Value);
            if (room != null)
            {
                room.Status = RoomStatus.Dirty;
                _unitOfWork.Rooms.Update(room);
            }
        }

        reservation.Status = ReservationStatus.CheckedOut;
        reservation.ActualCheckOut = DateTime.UtcNow;
        reservation.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.Reservations.Update(reservation);
        await _unitOfWork.SaveChangesAsync();

        await _notificationService.SendSystemNotificationAsync(
            "Guest Checked-Out",
            $"Guest checked out of Room {reservation.Room?.RoomNumber}",
            NotificationType.CheckOut
        );

        var details = await _unitOfWork.Reservations.GetReservationWithDetailsAsync(reservation.Id);
        return MapToDto(details!);
    }

    public async Task<IEnumerable<RoomDto>> GetEligibleRoomsForAssignmentAsync(Guid reservationId)
    {
        var reservation = await _unitOfWork.Reservations.GetByIdAsync(reservationId);
        if (reservation == null) throw new KeyNotFoundException($"Reservation with ID {reservationId} not found.");

        var eligible = await RunAutoAssignmentAlgorithmAsync(reservation);
        return eligible.Select(r => new RoomDto(
            r.Id, r.RoomNumber, r.Floor, r.RoomTypeId, r.RoomType?.Name ?? "Unknown", r.Status, r.IsActive, r.PricePerNight, r.Description, r.MaxOccupancy, r.HasElevatorAccess, r.LastCleanedAt, r.CleanedAt
        ));
    }

    private async Task<List<Room>> RunAutoAssignmentAlgorithmAsync(Reservation reservation)
    {
        // 1. Get all rooms matching type
        var typeName = reservation.RoomType.ToString();
        var roomType = await _unitOfWork.RoomTypes.GetByNameAsync(typeName);
        if (roomType == null) return new List<Room>();

        // Get available rooms for dates
        var availableRooms = await _unitOfWork.Rooms.GetAvailableRoomsAsync(reservation.CheckInDate, reservation.CheckOutDate, reservation.RoomType);

        // Filter and Rank based on Priority rules:
        // Priority 1: Room Type Match (handled by type query)
        // Priority 2: Clean Room Only (RoomStatus.Clean)
        // Priority 3: Longest Clean Room First (CleanedAt ascending)
        // Priority 4: Preferred Floor
        // Priority 5: Elevator/Stair Access Preference
        
        var query = availableRooms
            .Where(r => r.Status == RoomStatus.Clean)
            .OrderBy(r => r.CleanedAt ?? DateTime.MinValue) // Longest clean first (earlier CleanedAt = clean longest)
            .ToList();

        // Sort by preferences if they exist
        return query.OrderByDescending(r => reservation.PreferredFloor.HasValue && r.Floor == reservation.PreferredFloor.Value)
                    .ThenByDescending(r => reservation.PreferElevatorAccess.HasValue && r.HasElevatorAccess == reservation.PreferElevatorAccess.Value)
                    .ThenBy(r => r.CleanedAt ?? DateTime.UtcNow)
                    .ToList();
    }

    private static ReservationDto MapToDto(Reservation res)
    {
        return new ReservationDto(
            res.Id,
            res.GuestId,
            $"{res.Guest?.FirstName} {res.Guest?.LastName}",
            res.RoomId,
            res.Room?.RoomNumber,
            res.CheckInDate,
            res.CheckOutDate,
            res.ActualCheckIn,
            res.ActualCheckOut,
            res.Status,
            res.NumberOfGuests,
            res.SpecialRequests,
            res.TotalAmount,
            res.PreferredFloor,
            res.PreferElevatorAccess,
            res.RoomType,
            res.CreatedBy,
            res.CreatedAt,
            res.UpdatedAt
        );
    }
}
