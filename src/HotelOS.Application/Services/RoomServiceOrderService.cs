using HotelOS.Application.DTOs;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Domain.Interfaces;

namespace HotelOS.Application.Services;

public interface IRoomServiceOrderService
{
    Task<OrderDto> CreateOrderAsync(CreateOrderRequest request);
    Task<OrderDto> GetOrderByIdAsync(Guid id);
    Task<IEnumerable<OrderDto>> GetActiveOrdersAsync();
    Task<IEnumerable<OrderDto>> GetKitchenQueueAsync();
    Task<IEnumerable<OrderDto>> GetOrdersByRoomAsync(Guid roomId);
    Task<OrderDto> UpdateOrderStatusAsync(Guid orderId, UpdateOrderStatusRequest request);
}

public class RoomServiceOrderService : IRoomServiceOrderService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly INotificationService _notificationService;

    public RoomServiceOrderService(IUnitOfWork unitOfWork, INotificationService notificationService)
    {
        _unitOfWork = unitOfWork;
        _notificationService = notificationService;
    }

    public async Task<OrderDto> CreateOrderAsync(CreateOrderRequest request)
    {
        var orderNumber = $"ORD-{DateTime.UtcNow:yyyyMMddHHmmss}-{new Random().Next(1000, 9999)}";
        
        var order = new Order
        {
            GuestId = request.GuestId,
            RoomId = request.RoomId,
            OrderNumber = orderNumber,
            Status = OrderStatus.Received,
            Notes = request.Notes,
            TotalAmount = 0
        };

        decimal totalAmount = 0;
        foreach (var item in request.Items)
        {
            var itemTotal = item.Quantity * item.UnitPrice;
            totalAmount += itemTotal;

            order.Items.Add(new OrderItem
            {
                ItemName = item.ItemName,
                Description = item.Description,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice,
                TotalPrice = itemTotal,
                Notes = item.Notes
            });
        }

        order.TotalAmount = totalAmount;

        await _unitOfWork.Orders.AddAsync(order);
        await _unitOfWork.SaveChangesAsync();

        await _notificationService.SendSystemNotificationAsync(
            "New Room Service Order",
            $"Order {orderNumber} received for Room. Total: {totalAmount:C}",
            NotificationType.NewOrder
        );

        var details = await _unitOfWork.Orders.GetOrderWithDetailsAsync(order.Id);
        return MapToDto(details!);
    }

    public async Task<OrderDto> GetOrderByIdAsync(Guid id)
    {
        var order = await _unitOfWork.Orders.GetOrderWithDetailsAsync(id);
        if (order == null) throw new KeyNotFoundException($"Order with ID {id} not found.");
        return MapToDto(order);
    }

    public async Task<IEnumerable<OrderDto>> GetActiveOrdersAsync()
    {
        var orders = await _unitOfWork.Orders.GetActiveOrdersAsync();
        return orders.Select(MapToDto);
    }

    public async Task<IEnumerable<OrderDto>> GetKitchenQueueAsync()
    {
        var orders = await _unitOfWork.Orders.GetOrdersByStatusAsync(OrderStatus.Received);
        var preparingOrders = await _unitOfWork.Orders.GetOrdersByStatusAsync(OrderStatus.Preparing);
        var readyOrders = await _unitOfWork.Orders.GetOrdersByStatusAsync(OrderStatus.Ready);

        var queue = orders.Concat(preparingOrders).Concat(readyOrders);
        return queue.Select(MapToDto);
    }

    public async Task<IEnumerable<OrderDto>> GetOrdersByRoomAsync(Guid roomId)
    {
        var orders = await _unitOfWork.Orders.GetOrdersByRoomAsync(roomId);
        return orders.Select(MapToDto);
    }

    public async Task<OrderDto> UpdateOrderStatusAsync(Guid orderId, UpdateOrderStatusRequest request)
    {
        var order = await _unitOfWork.Orders.GetOrderWithDetailsAsync(orderId);
        if (order == null) throw new KeyNotFoundException($"Order with ID {orderId} not found.");

        var oldStatus = order.Status;
        if (request.Status.HasValue)
        {
            order.Status = request.Status.Value;
        }
        if (request.AssignedToId.HasValue)
        {
            order.AssignedToId = request.AssignedToId.Value;
        }

        if (request.Status == OrderStatus.Delivered)
        {
            order.DeliveredAt = DateTime.UtcNow;

            // Automatically add charges to the guest's bill when delivered
            await AddChargesToGuestBillAsync(order);
        }

        order.UpdatedAt = DateTime.UtcNow;
        _unitOfWork.Orders.Update(order);
        await _unitOfWork.SaveChangesAsync();

        // Send SignalR real-time update
        await _notificationService.SendSystemNotificationAsync(
            "Order Status Updated",
            $"Order {order.OrderNumber} updated from {oldStatus} to {request.Status}",
            NotificationType.NewOrder
        );

        var details = await _unitOfWork.Orders.GetOrderWithDetailsAsync(orderId);
        return MapToDto(details!);
    }

    private async Task AddChargesToGuestBillAsync(Order order)
    {
        // Find checked-in reservation for this room & guest
        var reservations = await _unitOfWork.Reservations.GetReservationsByGuestAsync(order.GuestId);
        var activeRes = reservations.FirstOrDefault(r => r.RoomId == order.RoomId && r.Status == ReservationStatus.CheckedIn);

        if (activeRes == null)
        {
            // Fallback: search for any checked-in reservation for the room
            var activeReservations = await _unitOfWork.Reservations.GetActiveReservationsAsync();
            activeRes = activeReservations.FirstOrDefault(r => r.RoomId == order.RoomId && r.Status == ReservationStatus.CheckedIn);
        }

        if (activeRes != null)
        {
            var bill = await _unitOfWork.Bills.GetBillByReservationAsync(activeRes.Id);
            if (bill != null)
            {
                foreach (var item in order.Items)
                {
                    var billItem = new BillItem
                    {
                        BillId = bill.Id,
                        Description = $"Room Service: {item.ItemName} (Qty: {item.Quantity})",
                        ItemType = BillItemType.FoodCharge,
                        Quantity = item.Quantity,
                        UnitPrice = item.UnitPrice,
                        TotalPrice = item.TotalPrice,
                        ServiceDate = DateTime.UtcNow
                    };
                    bill.Items.Add(billItem);
                }

                // Recalculate bill totals
                bill.TotalAmount = bill.Items.Sum(i => i.TotalPrice);
                bill.TaxAmount = bill.TotalAmount * 0.10m; // 10% Tax
                bill.FinalAmount = bill.TotalAmount + bill.TaxAmount - bill.DiscountAmount;
                bill.UpdatedAt = DateTime.UtcNow;

                _unitOfWork.Bills.Update(bill);
            }
        }
    }

    private static OrderDto MapToDto(Order order)
    {
        return new OrderDto(
            order.Id,
            order.GuestId,
            order.Guest != null ? $"{order.Guest.FirstName} {order.Guest.LastName}" : "Unknown",
            order.RoomId,
            order.Room?.RoomNumber ?? "Unknown",
            order.OrderNumber,
            order.Status,
            order.TotalAmount,
            order.Notes,
            order.DeliveredAt,
            order.AssignedToId,
            order.AssignedTo != null ? $"{order.AssignedTo.FirstName} {order.AssignedTo.LastName}" : null,
            order.Items.Select(i => new OrderItemDto(i.Id, i.ItemName, i.Description, i.Quantity, i.UnitPrice, i.TotalPrice, i.Notes)).ToList(),
            order.CreatedAt
        );
    }
}
