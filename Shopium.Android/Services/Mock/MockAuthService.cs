using Shopium.Models;

namespace Shopium.Services.Mock;

public class MockAuthService(MockDatabase db) : IAuthService
{
    private const string TokenPrefix = "mock:";

    public async Task<AuthResponse> LoginAsync(string username, string password)
    {
        await Task.Delay(400);

        var account = db.Users.FirstOrDefault(u =>
            u.User.Username.Equals(username, StringComparison.OrdinalIgnoreCase) && u.Password == password);

        return account.User is null
            ? throw new ServiceException(ServiceError.InvalidCredentials)
            : Respond(account.User);
    }

    public async Task<AuthResponse> RegisterCustomerAsync(string username, string password)
    {
        await Task.Delay(400);
        return Respond(db.AddUser(username, password, UserRole.Customer));
    }

    public async Task<AuthResponse> RegisterSellerAsync(SellerRegistration registration)
    {
        await Task.Delay(400);

        var seller = db.AddUser(registration.Username, registration.Password, UserRole.Seller);
        // режим MANUAL_APPROVAL: магазин активирует администратор
        db.AddStore(seller, registration.StoreName, registration.StoreDescription,
            registration.StoreAddress, StoreStatus.Pending);

        return Respond(seller);
    }

    public Task<User> GetUserAsync(string token)
    {
        var user = db.Users
            .Select(u => u.User)
            .FirstOrDefault(u => TokenPrefix + u.Username == token);

        return user is null
            ? Task.FromException<User>(new ServiceException(ServiceError.SessionExpired))
            : Task.FromResult(user);
    }

    private static AuthResponse Respond(User user) => new(TokenPrefix + user.Username, user);
}
