using Microsoft.EntityFrameworkCore;
using DocVersionControl.Models;

namespace DocVersionControl.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) {}

    public DbSet<User>            Users            => Set<User>();
    public DbSet<Document>        Documents        => Set<Document>();
    public DbSet<DocumentVersion> DocumentVersions => Set<DocumentVersion>();
    public DbSet<ActivityLog>     ActivityLogs     => Set<ActivityLog>();

    protected override void OnModelCreating(ModelBuilder m)
    {
        // Document → CurrentVersion (puede ser null)
        m.Entity<Document>()
            .HasOne(d => d.CurrentVersion)
            .WithMany()
            .HasForeignKey(d => d.CurrentVersionId)
            .OnDelete(DeleteBehavior.SetNull);

        // Document → Creator
        m.Entity<Document>()
            .HasOne(d => d.Creator)
            .WithMany(u => u.Documents)
            .HasForeignKey(d => d.CreatedBy)
            .OnDelete(DeleteBehavior.Restrict);

        // DocumentVersion → Document
        m.Entity<DocumentVersion>()
            .HasOne(v => v.Document)
            .WithMany(d => d.Versions)
            .HasForeignKey(v => v.DocumentId)
            .OnDelete(DeleteBehavior.Cascade);

        // DocumentVersion → Creator
        m.Entity<DocumentVersion>()
            .HasOne(v => v.Creator)
            .WithMany(u => u.Versions)
            .HasForeignKey(v => v.CreatedBy)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
