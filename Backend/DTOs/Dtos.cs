namespace DocVersionControl.DTOs;

public record LoginDto(string Email, string Password);
public record RegisterDto(string Name, string Email, string Password, string Role = "editor");
public record CreateDocumentDto(string Name, string Description = "");

public class AuthResponseDto
{
    public string Token  { get; set; } = "";
    public string Name   { get; set; } = "";
    public string Role   { get; set; } = "";
    public int    UserId { get; set; }
}

public class DocumentResponseDto
{
    public int      Id                   { get; set; }
    public string   Name                 { get; set; } = "";
    public string   Description          { get; set; } = "";
    public int?     CurrentVersionNumber { get; set; }
    public string?  CreatorName          { get; set; }
    public DateTime CreatedAt            { get; set; }
    public int      VersionCount         { get; set; }
}

public class VersionResponseDto
{
    public int      Id            { get; set; }
    public int      DocumentId    { get; set; }
    public int      VersionNumber { get; set; }
    public string   FileName      { get; set; } = "";
    public long     FileSize      { get; set; }
    public string   MimeType      { get; set; } = "";
    public string   Comment       { get; set; } = "";
    public string?  CreatorName   { get; set; }
    public DateTime CreatedAt     { get; set; }
}
