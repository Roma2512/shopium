using Shopium.Models;

namespace Shopium.Services;

public class SessionService(IAuthService auth, ISecureStorage storage, ApiClient api)
{
    private const string TokenKey = "auth_token";

    public User? CurrentUser { get; private set; }

    protected virtual bool Accepts(User user) => user.Role == UserRole.Customer;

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

        if (!Accepts(CurrentUser))
        {
            Logout();
            return null;
        }

        return CurrentUser;
    }

    public async Task ChangeUsernameAsync(string username)
    {
        await auth.ChangeUsernameAsync(username);
        CurrentUser!.Username = username;
    }

    public async Task ChangePasswordAsync(string password, string newPassword)
    {
        var token = await auth.ChangePasswordAsync(password, newPassword);
        if (token.Length == 0)
            return;

        api.Token = token;
        await storage.SetAsync(TokenKey, token);
    }

    public async Task<User> RefreshUserAsync() =>
        CurrentUser = await auth.GetUserAsync(api.Token!);

    public void Logout()
    {
        storage.Remove(TokenKey);
        api.Token = null;
        CurrentUser = null;
    }

    private async Task<User> StartAsync(AuthResponse response)
    {
        if (Accepts(response.User))
        {
            await storage.SetAsync(TokenKey, response.Token);
            CurrentUser = response.User;
        }

        return response.User;
    }
}