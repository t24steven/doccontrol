namespace DocVersionControl.Models;

public class Document
{
    public int    Id               { get; set; }
    public string Name             { get; set; } = "";
    public string Description      { get; set; } = "";
    public int?   CurrentVersionId { get; set; }
    public int    CreatedBy        { get; set; }
    public DateTime CreatedAt      { get; set; } = DateTime.UtcNow;

    public User?            Creator        { get; set; }
    public DocumentVersion? CurrentVersion { get; set; }
    public ICollection<DocumentVersion> Versions { get; set; } = [];
}
