using Shopium.Models;

namespace Shopium.Services;

public class SessionService(IAuthService auth, ISecureStorage storage)
{
    private const string TokenKey = "auth_token";

    public User? CurrentUser { get; private set; }

    public async Task<User> LoginAsync(string identifier, string password) =>
        await StartAsync(await auth.LoginAsync(identifier, password));

    public async Task<User> RegisterCustomerAsync(string username, string email, string password) =>
        await StartAsync(await auth.RegisterCustomerAsync(username, email, password));

    public async Task<User?> RestoreAsync()
    {
        string? token;
        try
        {
            token = await storage.GetAsync(TokenKey);
        }
        catch (Exception)
        {
            storage.RemoveAll();
            return null;
        }

        if (token is null)
            return null;

        try
        {
            CurrentUser = await auth.GetUserAsync(token);
        }
        catch (ServiceException ex) when (ex.Error == ServiceError.SessionExpired)
        {
            Logout();
            return null;
        }
        catch (ServiceException)
        {
            return null;
        }

        if (CurrentUser.Role != UserRole.Customer)
        {
            Logout();
            return null;
        }

        return CurrentUser;
    }

    public void Logout()
    {
        storage.Remove(TokenKey);
        CurrentUser = null;
    }

    private async Task<User> StartAsync(AuthResponse response)
    {
        if (response.User.Role == UserRole.Customer)
        {
            await storage.SetAsync(TokenKey, response.Token);
            CurrentUser = response.User;
        }

        return response.User;
    }
}