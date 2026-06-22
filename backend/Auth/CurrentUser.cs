using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace Backend.Auth;

public static class CurrentUser
{
    public static Guid Id(ClaimsPrincipal principal)
    {
        var sub = principal.FindFirstValue(JwtRegisteredClaimNames.Sub)
            ?? principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (sub is null || !Guid.TryParse(sub, out var id))
            throw new UnauthorizedAccessException("Missing or invalid user id claim.");
        return id;
    }
}
