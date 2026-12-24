using System.Text.Json;
using Shopium.Models;

namespace Shopium.Services;

public class ApiAuthService(ApiClient api) : IAuthService
{
    public async Task<AuthResponse> LoginAsync(string identifier, string password)
    {
        var response = await api.PostAsync("login", new { identifier, password });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.InvalidCredentials);

        var token = response.GetProperty("token").GetString()!;
        return new AuthResponse(token, await GetUserAsync(token));
    }

    public async Task<AuthResponse> RegisterCustomerAsync(string username, string email, string password)
    {
        var response = await api.PostAsync("registration", new { username, email, password });
        if (!response.IsOk())
            throw new ServiceException(response.ErrorCode() switch
            {
                2 => ServiceError.UsernameLength,
                3 => ServiceError.UsernameHasAt,
                4 => ServiceError.PasswordTooShort,
                5 => ServiceError.InvalidEmail,
                6 => ServiceError.UsernameTaken,
                7 => ServiceError.EmailTaken,
                _ => ServiceError.Unknown
            });

        return await LoginAsync(username, password);
    }

    public async Task<User> GetUserAsync(string token)
    {
        api.Token = token;
        JsonElement response;
        try
        {
            response = await api.PostAsync("auth");
        }
        catch (ServiceException ex) when (ex.Error == ServiceError.Server)
        {
            throw new ServiceException(ServiceError.SessionExpired);
        }

        if (!response.IsOk())
            throw new ServiceException(ServiceError.SessionExpired);

        var user = response.GetProperty("user");
        Enum.TryParse<UserRole>(user.GetProperty("role").GetString(), true, out var role);
        return new User
        {
            Id = user.GetProperty("id").GetInt32(),
            Username = user.GetProperty("username").GetString()!,
            Email = user.GetProperty("email").GetString()!,
            Role = role
        };
    }

    public async Task ChangeUsernameAsync(string username)
    {
        var response = await api.PostAsync("settings", new { username });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.Server);
    }

    public async Task<string> ChangePasswordAsync(string password, string newPassword)
    {
        var response = await api.PostAsync("password", new { password, new_password = newPassword });
        if (response.IsOk())
            return response.GetText("token");

        throw new ServiceException(response.TryGetProperty("err", out var err)
            ? err.GetInt32() switch
            {
                0 => ServiceError.WrongPassword,
                1 => ServiceError.PasswordTooShort,
                _ => ServiceError.Unknown
            }
            : ServiceError.Server);
    }
}