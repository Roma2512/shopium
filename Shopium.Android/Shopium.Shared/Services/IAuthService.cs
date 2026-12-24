using Shopium.Models;

namespace Shopium.Services;

public interface IAuthService
{
    Task<AuthResponse> LoginAsync(string identifier, string password);
    Task<AuthResponse> RegisterCustomerAsync(string username, string email, string password);
    Task<User> GetUserAsync(string token);
    Task ChangeUsernameAsync(string username);
    Task<string> ChangePasswordAsync(string password, string newPassword);
}