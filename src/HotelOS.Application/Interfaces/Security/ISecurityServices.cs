namespace HotelOS.Application.Interfaces.Security;

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
}

public interface IJwtProvider
{
    (string Token, string RefreshToken, DateTime Expiration) GenerateTokens(Domain.Entities.User user);
    System.Security.Claims.ClaimsPrincipal? GetPrincipalFromExpiredToken(string token);
}
