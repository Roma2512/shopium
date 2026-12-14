namespace Shopium.Models;

public record AuthResponse(string Token, User User);

public record SellerRegistration(
    string Username,
    string Password,
    string StoreName,
    string StoreDescription,
    string StoreAddress);
