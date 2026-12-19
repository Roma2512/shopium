using Shopium.Models;

namespace Shopium.Services;

public class ApiOrderService(ApiClient api) : IOrderService
{
    public async Task CheckoutAsync(string address)
    {
        var response = await api.PostAsync("order_cart", new { address });
        if (!response.IsOk())
            throw new ServiceException(ServiceError.Server);
    }
}