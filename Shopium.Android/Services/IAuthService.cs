using Shopium.Models;

namespace Shopium.Services;

public interface IAuthService
{
    Task<AuthResponse> LoginAsync(string username, string password);
    Task<AuthResponse> RegisterCustomerAsync(string username, string password);
    Task<AuthResponse> RegisterSellerAsync(SellerRegistration registration);
    Task<User> GetUserAsync(string token);
}
