using DVC.Application.Abstractions;
using FluentValidation;
using FluentValidation.Results;
using Microsoft.EntityFrameworkCore;

namespace DVC.Application.Common;

/// <summary>Small input guards. Failures surface as 400 through the exception middleware.</summary>
public static class Validate
{
    public static void Fail(string field, string message) =>
        throw new ValidationException(new[] { new ValidationFailure(field, message) });

    public static void Text(string? value, string field, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value)) Fail(field, $"{field} is required.");
        if (value!.Length > maxLength) Fail(field, $"{field} must be at most {maxLength} characters.");
    }

    public static void MaxLength(string? value, string field, int maxLength)
    {
        if (value is not null && value.Length > maxLength) Fail(field, $"{field} must be at most {maxLength} characters.");
    }

    /// <summary>Stored links are rendered as anchors in the portals, so only web URLs are accepted.</summary>
    public static void WebUrl(string? value, string field)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            Fail(field, $"{field} must be an http(s) URL.");
    }
}

public static class OfficerLookup
{
    /// <summary>
    /// Assignments store the officer <em>profile</em> id; notifications are addressed to the user id.
    /// Ids without a matching profile are returned unchanged.
    /// </summary>
    public static async Task<Guid> OfficerUserIdAsync(this IAppDbContext db, Guid officerId, CancellationToken ct = default) =>
        await db.OfficerProfiles.Where(o => o.Id == officerId).Select(o => (Guid?)o.UserId).FirstOrDefaultAsync(ct) ?? officerId;

    public static async Task EnsureOfficerExistsAsync(this IAppDbContext db, Guid officerId, CancellationToken ct = default)
    {
        if (!await db.OfficerProfiles.AnyAsync(o => o.Id == officerId && o.IsActive, ct))
            throw NotFoundException.For("Officer", officerId);
    }
}
