using Shopium.Models;

namespace Shopium.Services;

public class SellerSession(IAuthService auth, ISecureStorage storage, ApiClient api)
    : SessionService(auth, storage, api)
{
    protected override bool Accepts(User user) => user.Role != UserRole.Admin;
}
