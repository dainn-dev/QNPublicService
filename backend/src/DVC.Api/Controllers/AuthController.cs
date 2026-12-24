using System.Security.Claims;
using DVC.Application.Abstractions.Identity;
using DVC.Application.Features.Users;
using DVC.Domain.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DVC.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IIdentityService _identity;

    private readonly ManageUsersService _users;

    public AuthController(IIdentityService identity, ManageUsersService users)
    {
        _identity = identity;
        _users = users;
    }

    public sealed record RegisterRequest(string Email, string? Username, string Password, string? FullName = null, string? Phone = null);
    public sealed record LoginRequest(string Email, string Password);
    public sealed record RefreshRequest(string RefreshToken);

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req, CancellationToken ct)
    {
        var user = await _users.CreateAsync(new CreateUserDto(
            req.Email, string.IsNullOrWhiteSpace(req.Username) ? req.Email : req.Username, req.Password,
            req.FullName, req.Phone, Address: null, Role: Roles.Citizen), ct);
        return Ok(new { userId = user.Id });
    }

    [HttpGet("profile")]
    [Authorize]
    public async Task<IActionResult> Profile([FromServices] ICurrentUser current, CancellationToken ct)
        => Ok(await _users.GetAsync(current.RequireUserId(), ct));

    [HttpPut("profile")]
    [Authorize]
    public async Task<IActionResult> UpdateProfile([FromServices] ICurrentUser current, [FromBody] UpdateUserProfileDto dto, CancellationToken ct)
        => Ok(await _users.UpdateProfileAsync(current.RequireUserId(), dto, ct));

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginRequest req, CancellationToken ct)
    {
        var result = await _identity.LoginAsync(req.Email, req.Password, ClientIp, UserAgent, ct);
        return Ok(result);
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<IActionResult> Refresh([FromBody] RefreshRequest req, CancellationToken ct)
    {
        var result = await _identity.RefreshTokenAsync(req.RefreshToken, ClientIp, UserAgent, ct);
        return Ok(result);
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (Guid.TryParse(sub, out var userId))
            await _identity.LogoutAsync(userId, ct);
        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        var claims = User.Claims.Select(c => new { c.Type, c.Value });
        return Ok(new
        {
            id = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub"),
            name = User.Identity?.Name,
            roles = User.FindAll(ClaimTypes.Role).Select(c => c.Value),
            claims
        });
    }

    private string? ClientIp => HttpContext.Connection.RemoteIpAddress?.ToString();
    private string? UserAgent => Request.Headers.UserAgent.ToString();
}
