using DocVersionControl.Models;

namespace DocVersionControl.Data;

public static class DbSeeder
{
    public static void Seed(AppDbContext db)
    {
        if (!db.Users.Any())
        {
            db.Users.Add(new User
            {
                Name         = "Administrador",
                Email        = "admin@doccontrol.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
                Role         = "admin"
            });
            db.SaveChanges();
        }
    }
}
