using Microsoft.EntityFrameworkCore;
using DocVersionControl.Data;
using DocVersionControl.DTOs;
using DocVersionControl.Models;

namespace DocVersionControl.Services;

public interface IDocumentService
{
    Task<List<DocumentResponseDto>>           GetAllAsync();
    Task<DocumentResponseDto?>                GetByIdAsync(int id);
    Task<DocumentResponseDto>                 CreateAsync(CreateDocumentDto dto, int userId);
    Task<VersionResponseDto>                  AddVersionAsync(int docId, IFormFile file, string comment, int userId);
    Task<List<VersionResponseDto>>            GetVersionsAsync(int docId);
    Task<(byte[] data, string name, string mime)?> DownloadAsync(int versionId);
    Task<VersionResponseDto?>                 RestoreAsync(int versionId, int userId);
    Task<bool>                                DeleteAsync(int id);
}

public class DocumentService : IDocumentService
{
    private readonly AppDbContext       _db;
    private readonly IWebHostEnvironment _env;

    public DocumentService(AppDbContext db, IWebHostEnvironment env) { _db = db; _env = env; }

    public async Task<List<DocumentResponseDto>> GetAllAsync() =>
        await _db.Documents
            .Include(d => d.Creator).Include(d => d.CurrentVersion).Include(d => d.Versions)
            .Select(d => new DocumentResponseDto {
                Id = d.Id, Name = d.Name, Description = d.Description,
                CurrentVersionNumber = d.CurrentVersion != null ? d.CurrentVersion.VersionNumber : (int?)null,
                CreatorName  = d.Creator != null ? d.Creator.Name : "Sistema",
                CreatedAt    = d.CreatedAt,
                VersionCount = d.Versions.Count
            }).ToListAsync();

    public async Task<DocumentResponseDto?> GetByIdAsync(int id)
    {
        var d = await _db.Documents
            .Include(d => d.Creator).Include(d => d.CurrentVersion).Include(d => d.Versions)
            .FirstOrDefaultAsync(d => d.Id == id);
        if (d == null) return null;
        return new DocumentResponseDto {
            Id = d.Id, Name = d.Name, Description = d.Description,
            CurrentVersionNumber = d.CurrentVersion?.VersionNumber,
            CreatorName  = d.Creator?.Name ?? "Sistema",
            CreatedAt    = d.CreatedAt,
            VersionCount = d.Versions.Count
        };
    }

    public async Task<DocumentResponseDto> CreateAsync(CreateDocumentDto dto, int userId)
    {
        var doc = new Document { Name = dto.Name, Description = dto.Description, CreatedBy = userId };
        _db.Documents.Add(doc);
        await _db.SaveChangesAsync();
        return (await GetByIdAsync(doc.Id))!;
    }

    public async Task<VersionResponseDto> AddVersionAsync(int docId, IFormFile file, string comment, int userId)
    {
        var doc = await _db.Documents.FindAsync(docId) ?? throw new Exception("Documento no encontrado");

        var last = await _db.DocumentVersions
            .Where(v => v.DocumentId == docId)
            .MaxAsync(v => (int?)v.VersionNumber) ?? 0;

        var newNum = last + 1;
        var dir    = Path.Combine(_env.ContentRootPath, "Storage", docId.ToString());
        Directory.CreateDirectory(dir);

        var ext  = Path.GetExtension(file.FileName);
        var path = Path.Combine(dir, $"v{newNum}{ext}");
        await using (var fs = new FileStream(path, FileMode.Create))
            await file.CopyToAsync(fs);

        var version = new DocumentVersion {
            DocumentId    = docId,     VersionNumber = newNum,
            FilePath      = path,      FileName      = file.FileName,
            FileSize      = file.Length, MimeType    = file.ContentType,
            Comment       = comment,   CreatedBy     = userId
        };
        _db.DocumentVersions.Add(version);
        await _db.SaveChangesAsync();

        doc.CurrentVersionId = version.Id;
        _db.ActivityLogs.Add(new ActivityLog {
            DocumentId = docId, UserId = userId,
            Action = newNum == 1 ? "CREATED" : "VERSION_ADDED",
            Details = $"Versión {newNum}: {comment}"
        });
        await _db.SaveChangesAsync();

        return ToDto(version, "Sistema");
    }

    public async Task<List<VersionResponseDto>> GetVersionsAsync(int docId) =>
        await _db.DocumentVersions.Include(v => v.Creator)
            .Where(v => v.DocumentId == docId)
            .OrderByDescending(v => v.VersionNumber)
            .Select(v => new VersionResponseDto {
                Id = v.Id, DocumentId = v.DocumentId, VersionNumber = v.VersionNumber,
                FileName = v.FileName, FileSize = v.FileSize, MimeType = v.MimeType,
                Comment  = v.Comment, CreatorName = v.Creator != null ? v.Creator.Name : "Sistema",
                CreatedAt = v.CreatedAt
            }).ToListAsync();

    public async Task<(byte[] data, string name, string mime)?> DownloadAsync(int versionId)
    {
        var v = await _db.DocumentVersions.FindAsync(versionId);
        if (v == null || !File.Exists(v.FilePath)) return null;
        return (await File.ReadAllBytesAsync(v.FilePath), v.FileName, v.MimeType);
    }

    public async Task<VersionResponseDto?> RestoreAsync(int versionId, int userId)
    {
        var src = await _db.DocumentVersions.FindAsync(versionId);
        if (src == null) return null;
        var doc = await _db.Documents.FindAsync(src.DocumentId);
        if (doc == null) return null;

        var last = await _db.DocumentVersions
            .Where(v => v.DocumentId == src.DocumentId)
            .MaxAsync(v => (int?)v.VersionNumber) ?? 0;

        var newNum = last + 1;
        var dir    = Path.Combine(_env.ContentRootPath, "Storage", src.DocumentId.ToString());
        Directory.CreateDirectory(dir);

        var ext     = Path.GetExtension(src.FilePath);
        var newPath = Path.Combine(dir, $"v{newNum}{ext}");
        File.Copy(src.FilePath, newPath, overwrite: true);

        var newVer = new DocumentVersion {
            DocumentId    = src.DocumentId, VersionNumber = newNum,
            FilePath      = newPath,        FileName      = src.FileName,
            FileSize      = src.FileSize,   MimeType      = src.MimeType,
            Comment       = $"Restaurado desde versión {src.VersionNumber}",
            CreatedBy     = userId
        };
        _db.DocumentVersions.Add(newVer);
        await _db.SaveChangesAsync();

        doc.CurrentVersionId = newVer.Id;
        _db.ActivityLogs.Add(new ActivityLog {
            DocumentId = src.DocumentId, UserId = userId, Action = "RESTORED",
            Details = $"v{src.VersionNumber} → nueva v{newNum}"
        });
        await _db.SaveChangesAsync();
        return ToDto(newVer, "Sistema");
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var doc = await _db.Documents.Include(d => d.Versions).FirstOrDefaultAsync(d => d.Id == id);
        if (doc == null) return false;
        foreach (var v in doc.Versions)
            if (File.Exists(v.FilePath)) File.Delete(v.FilePath);
        var dir = Path.Combine(_env.ContentRootPath, "Storage", id.ToString());
        if (Directory.Exists(dir)) Directory.Delete(dir, true);
        _db.Documents.Remove(doc);
        await _db.SaveChangesAsync();
        return true;
    }

    private static VersionResponseDto ToDto(DocumentVersion v, string creator) => new() {
        Id = v.Id, DocumentId = v.DocumentId, VersionNumber = v.VersionNumber,
        FileName = v.FileName, FileSize = v.FileSize, MimeType = v.MimeType,
        Comment = v.Comment, CreatorName = creator, CreatedAt = v.CreatedAt
    };
}
