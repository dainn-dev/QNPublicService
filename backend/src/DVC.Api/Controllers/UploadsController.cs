using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DVC.Api.Controllers;

/// <summary>
/// Stores files attached to requests and feedback. Files get an unguessable name and are served
/// read-only under <c>/uploads</c>; only the listed types are accepted so nothing scriptable is hosted.
/// </summary>
[ApiController]
[Route("api/uploads")]
[Authorize]
public sealed class UploadsController : ControllerBase
{
    private const long MaxBytes = 10 * 1024 * 1024;

    private static readonly Dictionary<string, string> AllowedTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".pdf"] = "application/pdf",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".png"] = "image/png",
        [".mp4"] = "video/mp4"
    };

    private readonly string _root;

    public UploadsController(IConfiguration config, IWebHostEnvironment env) => _root = UploadsRoot(config, env);

    public static string UploadsRoot(IConfiguration config, IWebHostEnvironment env) =>
        Path.GetFullPath(config["Uploads:Path"] ?? "uploads", env.ContentRootPath);

    [HttpPost]
    [RequestSizeLimit(MaxBytes + 64 * 1024)]
    public async Task<IActionResult> Upload(IFormFile file, CancellationToken ct)
    {
        var extension = Path.GetExtension(file.FileName);
        if (!AllowedTypes.TryGetValue(extension, out var contentType))
            return Problem("Only PDF, JPG, PNG and MP4 files are accepted.", statusCode: StatusCodes.Status400BadRequest);
        if (file.Length is 0 or > MaxBytes)
            return Problem("The file must be between 1 byte and 10 MB.", statusCode: StatusCodes.Status400BadRequest);

        Directory.CreateDirectory(_root);
        var storedName = Guid.NewGuid().ToString("N") + extension.ToLowerInvariant();
        await using (var target = System.IO.File.Create(Path.Combine(_root, storedName)))
            await file.CopyToAsync(target, ct);

        return Ok(new
        {
            url = $"{Request.Scheme}://{Request.Host}/uploads/{storedName}",
            fileName = Path.GetFileName(file.FileName),
            contentType,
            size = file.Length
        });
    }
}
