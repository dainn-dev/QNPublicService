using DVC.Application.Abstractions;
using DVC.Application.Abstractions.Identity;
using DVC.Application.Common;
using DVC.Domain.Common;
using DVC.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace DVC.Application.Features.Users;

/// <summary>
/// Admin-facing user management. Orchestrates account/role operations (DainnUser, via
/// <see cref="IIdentityService"/> / <see cref="IUserAdminService"/>) with the app-owned
/// <see cref="UserProfile"/> store so callers see one combined <see cref="AdminUserDto"/>.
/// </summary>
public sealed class ManageUsersService
{
    private readonly IAppDbContext _db;
    private readonly IUserAdminService _userAdmin;
    private readonly IIdentityService _identity;

    public ManageUsersService(IAppDbContext db, IUserAdminService userAdmin, IIdentityService identity)
    {
        _db = db;
        _userAdmin = userAdmin;
        _identity = identity;
    }

    public async Task<PagedResult<AdminUserDto>> ListAsync(int page, int pageSize, string? search, CancellationToken ct = default, string? role = null)
    {
        // Names and phone numbers live in the app's profile table, not in the identity store.
        List<Guid>? profileMatches = null;
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            profileMatches = await _db.UserProfiles
                .Where(p => (p.FullName != null && p.FullName.ToLower().Contains(term)) || (p.Phone != null && p.Phone.Contains(term)))
                .Select(p => p.UserId)
                .ToListAsync(ct);
        }
        var users = await _userAdmin.GetUsersAsync(page, pageSize, search, ct, new UserListFilter(role, profileMatches));
        var profiles = await LoadProfilesAsync(users.Items.Select(u => u.Id), ct);
        var items = users.Items.Select(u => Enrich(u, profiles)).ToList();
        return new PagedResult<AdminUserDto>(items, users.Page, users.PageSize, users.TotalCount);
    }

    public async Task<AdminUserDto> GetAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _userAdmin.GetUserAsync(userId, ct);
        var profile = await _db.UserProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == userId, ct);
        return WithProfile(user, profile);
    }

    public async Task<AdminUserDto> CreateAsync(CreateUserDto dto, CancellationToken ct = default)
    {
        if (!System.Text.RegularExpressions.Regex.IsMatch(dto.Email ?? "", @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
            Validate.Fail("email", "A valid email address is required.");
        Validate.Text(dto.Username, "username", 100);
        // Checked up front so an unknown role cannot leave a half-created account behind.
        var role = string.IsNullOrWhiteSpace(dto.Role) ? null : NormalizeRole(dto.Role);
        if ((dto.Password ?? "").Length < 8)
            Validate.Fail("password", "Password must be at least 8 characters.");

        var userId = await _identity.RegisterAsync(dto.Email!, dto.Username, dto.Password!, ct);

        _db.UserProfiles.Add(new UserProfile
        {
            UserId = userId,
            FullName = dto.FullName,
            Phone = dto.Phone,
            Address = dto.Address
        });
        await _db.SaveChangesAsync(ct);

        if (role is not null)
            await _userAdmin.AssignRoleAsync(userId, role, ct);

        return await GetAsync(userId, ct);
    }

    public async Task<AdminUserDto> UpdateProfileAsync(Guid userId, UpdateUserProfileDto dto, CancellationToken ct = default)
    {
        // Surface a 404 for an unknown account before creating an orphan profile row.
        var user = await _userAdmin.GetUserAsync(userId, ct);

        var profile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId, ct);
        if (profile is null)
        {
            profile = new UserProfile { UserId = userId };
            _db.UserProfiles.Add(profile);
        }
        profile.FullName = dto.FullName;
        profile.Phone = dto.Phone;
        profile.Address = dto.Address;
        await _db.SaveChangesAsync(ct);

        return WithProfile(user, profile);
    }

    // ----- Roles and lock state. Only a super admin may grant, revoke or lock out "super". -----

    public async Task AssignRoleAsync(Guid userId, string role, Guid actorId, bool actorIsSuper, CancellationToken ct = default)
    {
        var code = NormalizeRole(role);
        if (code == Roles.Super && !actorIsSuper)
            throw new ForbiddenException("Only a super admin can grant the super role.");
        var user = await _userAdmin.GetUserAsync(userId, ct);
        if (!HasRole(user, code))
            await _userAdmin.AssignRoleAsync(userId, code, ct);
    }

    public async Task RemoveRoleAsync(Guid userId, string role, Guid actorId, bool actorIsSuper, CancellationToken ct = default)
    {
        var code = NormalizeRole(role);
        if (code == Roles.Super && !actorIsSuper)
            throw new ForbiddenException("Only a super admin can revoke the super role.");
        if (userId == actorId && (code == Roles.Admin || code == Roles.Super))
            throw new ForbiddenException("You cannot remove your own administrator role.");
        var user = await _userAdmin.GetUserAsync(userId, ct);
        if (HasRole(user, code))
            await _userAdmin.RemoveRoleAsync(userId, code, ct);
    }

    public async Task SetLockedAsync(Guid userId, bool locked, Guid actorId, bool actorIsSuper, CancellationToken ct = default)
    {
        if (userId == actorId)
            throw new ForbiddenException("You cannot lock or unlock your own account.");
        var user = await _userAdmin.GetUserAsync(userId, ct);
        if (HasRole(user, Roles.Super) && !actorIsSuper)
            throw new ForbiddenException("Only a super admin can lock or unlock a super admin.");
        if (locked) await _userAdmin.LockAsync(userId, ct);
        else await _userAdmin.UnlockAsync(userId, ct);
    }

    private static string NormalizeRole(string role)
    {
        var code = (role ?? "").Trim().ToLowerInvariant();
        if (!Roles.All.Contains(code))
            Validate.Fail("role", "Unknown role.");
        return code;
    }

    private static bool HasRole(AdminUserDto user, string role) =>
        user.Roles.Contains(role, StringComparer.OrdinalIgnoreCase);

    private async Task<Dictionary<Guid, UserProfile>> LoadProfilesAsync(IEnumerable<Guid> userIds, CancellationToken ct)
    {
        var ids = userIds.ToList();
        if (ids.Count == 0) return new Dictionary<Guid, UserProfile>();

        return await _db.UserProfiles.AsNoTracking()
            .Where(p => ids.Contains(p.UserId))
            .ToDictionaryAsync(p => p.UserId, ct);
    }

    private static AdminUserDto Enrich(AdminUserDto user, IReadOnlyDictionary<Guid, UserProfile> profiles) =>
        WithProfile(user, profiles.TryGetValue(user.Id, out var p) ? p : null);

    private static AdminUserDto WithProfile(AdminUserDto user, UserProfile? profile) =>
        user with { FullName = profile?.FullName, Phone = profile?.Phone, Address = profile?.Address };
}
