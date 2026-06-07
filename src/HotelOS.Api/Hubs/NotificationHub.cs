using HotelOS.Application.DTOs;
using HotelOS.Application.Services;
using Microsoft.AspNetCore.SignalR;

namespace HotelOS.Api.Hubs;

public class NotificationHub : Hub
{
    public async Task JoinUserGroup(string userId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, userId);
    }

    public async Task LeaveUserGroup(string userId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, userId);
    }
}

public class SignalRNotificationPublisher : INotificationPublisher
{
    private readonly IHubContext<NotificationHub> _hubContext;

    public SignalRNotificationPublisher(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task PublishNotificationAsync(NotificationDto notification)
    {
        // Send to specific user if targeted, and broadcast to all for real-time dashboard updates
        if (notification.UserId != Guid.Empty)
        {
            await _hubContext.Clients.Group(notification.UserId.ToString())
                .SendAsync("ReceiveNotification", notification);
        }

        // Broadcast to all clients for general dashboard refresh
        await _hubContext.Clients.All.SendAsync("ReceiveSystemEvent", notification);
    }
}
