using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DocVersionControl.DTOs;
using DocVersionControl.Services;

namespace DocVersionControl.Controllers;

[ApiController, Route("api/documents"), Authorize]
public class DocumentsController : ControllerBase
{
    private readonly IDocumentService _svc;
    public DocumentsController(IDocumentService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await _svc.GetAllAsync());

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var d = await _svc.GetByIdAsync(id);
        return d == null ? NotFound() : Ok(d);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateDocumentDto dto)
        => Ok(await _svc.CreateAsync(dto, UserId()));

    [HttpPost("{id}/versions")]
    public async Task<IActionResult> AddVersion(
        int id, [FromForm] IFormFile file, [FromForm] string comment = "")
        => Ok(await _svc.AddVersionAsync(id, file, comment, UserId()));

    [HttpGet("{id}/versions")]
    public async Task<IActionResult> GetVersions(int id)
        => Ok(await _svc.GetVersionsAsync(id));

    [HttpGet("versions/{versionId}/download")]
    public async Task<IActionResult> Download(int versionId)
    {
        var r = await _svc.DownloadAsync(versionId);
        return r == null ? NotFound() : File(r.Value.data, r.Value.mime, r.Value.name);
    }

    [HttpPost("versions/{versionId}/restore")]
    public async Task<IActionResult> Restore(int versionId)
    {
        var r = await _svc.RestoreAsync(versionId, UserId());
        return r == null ? NotFound() : Ok(r);
    }

    [HttpDelete("{id}"), Authorize(Roles = "admin")]
    public async Task<IActionResult> Delete(int id)
        => await _svc.DeleteAsync(id) ? Ok() : NotFound();

    private int UserId() =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
