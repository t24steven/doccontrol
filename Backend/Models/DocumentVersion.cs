namespace DocVersionControl.Models;

public class DocumentVersion
{
    public int    Id            { get; set; }
    public int    DocumentId    { get; set; }
    public int    VersionNumber { get; set; }
    public string FilePath      { get; set; } = "";
    public string FileName      { get; set; } = "";
    public long   FileSize      { get; set; }
    public string MimeType      { get; set; } = "";
    public string Comment       { get; set; } = "";
    public int    CreatedBy     { get; set; }
    public DateTime CreatedAt   { get; set; } = DateTime.UtcNow;

    public Document? Document { get; set; }
    public User?     Creator  { get; set; }
}
