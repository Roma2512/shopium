using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public abstract class SellerViewModel(IStoreService stores, INavigator navigator) : BaseViewModel
{
    protected INavigator Navigator => navigator;

    protected async Task<Store?> GetActiveStoreAsync()
    {
        var store = await stores.GetMineAsync();
        if (store?.Status == StoreStatus.Active)
            return store;

        navigator.ShowPending();
        return null;
    }
}