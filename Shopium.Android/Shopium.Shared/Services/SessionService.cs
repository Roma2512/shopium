using Shopium.Models;

namespace Shopium.Services;

public class SessionService(IAuthService auth, ISecureStorage storage)
{
    private const string TokenKey = "auth_token";

    public User? CurrentUser { get; private set; }

    public async Task LoginAsync(string identifier, string password) =>
    await StartAsync(await auth.LoginAsync(identifier, password));

    public async Task RegisterCustomerAsync(string username, string email, string password) =>
        await StartAsync(await auth.RegisterCustomerAsync(username, email, password));

    async Task StartAsync(AuthResponse response)
    {
        CurrentUser = response.User;
        if (response.User.Role == UserRole.Customer)
            await SecureStorage.SetAsync(TokenKey, response.Token);
    }

    public async Task<User?> RestoreAsync()
    {
        string? token;
        try
        {
            token = await SecureStorage.GetAsync(TokenKey);
        }
        catch
        {
            SecureStorage.RemoveAll();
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
}