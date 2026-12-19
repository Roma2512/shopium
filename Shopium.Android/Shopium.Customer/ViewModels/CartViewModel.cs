using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class CartViewModel(ICartService cartService) : BaseViewModel
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(Total), nameof(IsEmpty))]
    private Cart _cart = new();

    public decimal Total => Cart.Total;
    public bool IsEmpty => Cart.Items.Count == 0;

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () => Cart = await cartService.GetAsync());

    [RelayCommand]
    private Task IncreaseAsync(CartItem item) =>
        item.Quantity < item.Stock ? ChangeAsync(item, item.Quantity + 1) : Task.CompletedTask;

    [RelayCommand]
    private Task DecreaseAsync(CartItem item) => ChangeAsync(item, item.Quantity - 1);

    [RelayCommand]
    private Task RemoveAsync(CartItem item) => ChangeAsync(item, 0);

    private async Task ChangeAsync(CartItem item, int quantity)
    {
        try
        {
            await cartService.SetQuantityAsync(item.Id, quantity);
            Cart = await cartService.GetAsync();
            ErrorKey = null;
        }
        catch (ServiceException ex)
        {
            ErrorKey = $"Error{ex.Error}";
        }
    }
}