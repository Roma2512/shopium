using Shopium.Models;

namespace Shopium.Services;

public interface IOrderService
{
    Task CheckoutAsync(string address);
}