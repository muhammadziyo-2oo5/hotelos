using System.Text;
using HotelOS.Api.Hubs;
using HotelOS.Api.Middlewares;
using HotelOS.Application;
using HotelOS.Application.Interfaces.Security;
using HotelOS.Application.Services;
using HotelOS.Domain.Entities;
using HotelOS.Domain.Enums;
using HotelOS.Infrastructure;
using HotelOS.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// Configure Serilog
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .WriteTo.File("Logs/hotelos_log-.txt", rollingInterval: RollingInterval.Day)
    .CreateLogger();

builder.Host.UseSerilog();

// Add services to the container
builder.Services.AddControllers();
builder.Services.AddSignalR();

// Register Clean Architecture Layers
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

// Register Notification Publisher implementation
builder.Services.AddScoped<INotificationPublisher, SignalRNotificationPublisher>();

// Register Background Services
builder.Services.AddHostedService<HotelOS.Api.Services.ReservationExpiryJob>();

// Configure JWT Authentication
var secretKey = builder.Configuration["Jwt:Secret"] ?? "SuperSecretHotelOSKeyThatIs32CharactersLong!";
var issuer = builder.Configuration["Jwt:Issuer"] ?? "HotelOS";
var audience = builder.Configuration["Jwt:Audience"] ?? "HotelOS-Clients";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = issuer,
        ValidAudience = audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey))
    };

    // Support token in QueryString for SignalR connections
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;
            if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
            {
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
    };
});

// Configure CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:3000")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// Swagger Setup
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "HotelOS API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Example: \"Authorization: Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

app.UseCors("AllowFrontend");

app.UseWebSockets();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Map SignalR Hubs
app.MapHub<NotificationHub>("/hubs/notifications");

// Database Migration & Seeding on Startup
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<HotelOSDbContext>();
        
        // Migrate database
        await context.Database.MigrateAsync();

        // Seed data
        var hasher = services.GetRequiredService<IPasswordHasher>();
        await SeedDatabaseAsync(context, hasher);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred while migrating or seeding the database.");
    }
}

app.Run();

// Seed logic method
static async Task SeedDatabaseAsync(HotelOSDbContext context, IPasswordHasher hasher)
{
    // Seed Room Types
    var roomTypeNames = Enum.GetNames<RoomType>();
    var seededTypes = new List<RoomTypeEntity>();

    foreach (var name in roomTypeNames)
    {
        var exists = await context.RoomTypes.AnyAsync(rt => rt.Name == name);
        if (!exists)
        {
            var basePrice = name switch
            {
                "Single" => 80.00m,
                "Double" => 120.00m,
                "Deluxe" => 180.00m,
                "Suite" => 350.00m,
                "Accessible" => 100.00m,
                _ => 100.00m
            };

            var occupancy = name switch
            {
                "Single" => 1,
                "Double" => 2,
                "Deluxe" => 3,
                "Suite" => 4,
                "Accessible" => 2,
                _ => 2
            };

            var type = new RoomTypeEntity
            {
                Name = name,
                Description = $"Luxury {name} guest room with standard amenities.",
                BasePrice = basePrice,
                MaxOccupancy = occupancy,
                Amenities = "WiFi, TV, A/C, MiniBar, Safe"
            };

            context.RoomTypes.Add(type);
            seededTypes.Add(type);
        }
    }

    if (seededTypes.Count > 0)
    {
        await context.SaveChangesAsync();
    }

    // Seed Default Administrator User
    var adminExists = await context.Users.AnyAsync(u => u.Role == UserRole.Administrator);
    if (!adminExists)
    {
        var admin = new User
        {
            Username = "admin",
            Email = "admin@hotelos.com",
            PasswordHash = hasher.Hash("Password123!"),
            FirstName = "System",
            LastName = "Administrator",
            Role = UserRole.Administrator,
            IsActive = true
        };
        context.Users.Add(admin);
        
        // Also seed default staff users for other roles to make the system fully functional and ready
        var rolesToSeed = new[]
        {
            (Role: UserRole.Receptionist, Name: "receptionist"),
            (Role: UserRole.Housekeeping, Name: "housekeeper"),
            (Role: UserRole.KitchenStaff, Name: "chef"),
            (Role: UserRole.RoomServiceStaff, Name: "delivery"),
            (Role: UserRole.MaintenanceStaff, Name: "handyman"),
            (Role: UserRole.HotelManager, Name: "manager")
        };

        foreach (var item in rolesToSeed)
        {
            context.Users.Add(new User
            {
                Username = item.Name,
                Email = $"{item.Name}@hotelos.com",
                PasswordHash = hasher.Hash("Password123!"),
                FirstName = item.Name,
                LastName = "Staff",
                Role = item.Role,
                IsActive = true
            });
        }

        await context.SaveChangesAsync();
    }

    // Seed some initial rooms if there are none
    var roomsExists = await context.Rooms.AnyAsync();
    if (!roomsExists)
    {
        var allTypes = await context.RoomTypes.ToListAsync();
        var typeDict = allTypes.ToDictionary(rt => rt.Name);

        // Seed 10 sample rooms
        var roomData = new[]
        {
            (RoomNo: "101", Floor: 1, Type: "Single", Price: 80.00m, Elev: true),
            (RoomNo: "102", Floor: 1, Type: "Double", Price: 120.00m, Elev: true),
            (RoomNo: "103", Floor: 1, Type: "Accessible", Price: 100.00m, Elev: true),
            (RoomNo: "201", Floor: 2, Type: "Double", Price: 125.00m, Elev: true),
            (RoomNo: "202", Floor: 2, Type: "Deluxe", Price: 180.00m, Elev: true),
            (RoomNo: "203", Floor: 2, Type: "Deluxe", Price: 180.00m, Elev: true),
            (RoomNo: "301", Floor: 3, Type: "Suite", Price: 350.00m, Elev: false),
            (RoomNo: "302", Floor: 3, Type: "Suite", Price: 350.00m, Elev: true)
        };

        foreach (var data in roomData)
        {
            if (typeDict.TryGetValue(data.Type, out var typeEntity))
            {
                context.Rooms.Add(new Room
                {
                    RoomNumber = data.RoomNo,
                    Floor = data.Floor,
                    RoomTypeId = typeEntity.Id,
                    PricePerNight = data.Price,
                    Status = RoomStatus.Available, // start Available by default
                    CleanedAt = DateTime.UtcNow,
                    LastCleanedAt = DateTime.UtcNow,
                    IsActive = true,
                    MaxOccupancy = typeEntity.MaxOccupancy,
                    HasElevatorAccess = data.Elev,
                    Description = $"{typeEntity.Name} room located on floor {data.Floor}."
                });
            }
        }
        await context.SaveChangesAsync();
    }
}
public partial class Program { }
