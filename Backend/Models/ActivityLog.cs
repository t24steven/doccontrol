namespace DocVersionControl.Models;

public class ActivityLog
{
    public int    Id         { get; set; }
    public int    DocumentId { get; set; }
    public int    UserId     { get; set; }
    public string Action     { get; set; } = "";
    public string Details    { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Document? Document { get; set; }
    public User?     User     { get; set; }
}
