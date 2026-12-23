namespace Shopium.Models;

public class Review
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Username { get; set; } = "";
    public int Rating { get; set; }
    public string Comment { get; set; } = "";
    public DateTime CreatedAt { get; set; }

    public string Stars => new string('★', Math.Clamp(Rating, 0, 5)).PadRight(5, '☆');
}