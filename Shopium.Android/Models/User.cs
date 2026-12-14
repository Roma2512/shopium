namespace Shopium.Models;

public enum UserRole
{
    Customer,
    Seller,
    Admin
}

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = "";
    public UserRole Role { get; set; }
    public string FullName { get; set; } = "";
    public string Phone { get; set; } = "";
}
