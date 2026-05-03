namespace DocVersionControl.Models;

public class User
{
    public int    Id           { get; set; }
    public string Name         { get; set; } = "";
    public string Email        { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role         { get; set; } = "editor"; // admin | editor | reader
    public DateTime CreatedAt  { get; set; } = DateTime.UtcNow;

    public ICollection<Document>        Documents { get; set; } = [];
    public ICollection<DocumentVersion> Versions  { get; set; } = [];
}
