using Shopium.Models;

namespace Shopium.Services;

public class SessionService(IAuthService auth, ISecureStorage storage)
{
    private const string TokenKey = "auth_token";

    public User? CurrentUser { get; private set; }

    public async Task<User> LoginAsync(string username, string password) =>
        await StartAsync(await auth.LoginAsync(username, password));

    public async Task<User> RegisterCustomerAsync(string username, string password) =>
        await StartAsync(await auth.RegisterCustomerAsync(username, password));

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
        if (response.User.Role != UserRole.Admin)
        {
            await storage.SetAsync(TokenKey, response.Token);
            CurrentUser = response.User;
        }

        return response.User;
    }
}