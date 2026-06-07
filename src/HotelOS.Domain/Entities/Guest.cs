using HotelOS.Domain.Common;

namespace HotelOS.Domain.Entities;

public class Guest : AuditableEntity
{
    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? Address { get; set; }

    public string? City { get; set; }

    public string? Country { get; set; }

    public string? IdNumber { get; set; }

    public string? IdType { get; set; }

    public DateTime DateOfBirth { get; set; }

    public bool VipStatus { get; set; }

    public string? Notes { get; set; }

    // Navigation properties
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}
