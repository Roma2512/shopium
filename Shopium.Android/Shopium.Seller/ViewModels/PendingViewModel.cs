using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class PendingViewModel(SessionService session, IStoreService stores, INavigator navigator)
    : BaseViewModel
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(Message), nameof(CanApply))]
    private Store? _store;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(Message), nameof(CanApply))]
    private bool _isLoaded;

    [ObservableProperty]
    private string _storeName = "";

    [ObservableProperty]
    private bool _isRefreshing;

    public bool CanApply => IsLoaded && (Store is null || Store.Status == StoreStatus.Archived);

    public string Message
    {
        get
        {
            if (!IsLoaded)
                return "";

            var key = Store?.Status switch
            {
                null => "StoreNotCreated",
                StoreStatus.Archived => "StoreRejected",
                StoreStatus.Blocked => "StoreStatusBlocked",
                _ => "StoreStatusPending"
            };
            return LocalizationService.Instance[key];
        }
    }

    protected override void OnLanguageChanged()
    {
        base.OnLanguageChanged();
        OnPropertyChanged(nameof(Message));
    }

    [RelayCommand]
    private Task CheckAsync() => RunAsync(LoadStoreAsync);

    [RelayCommand]
    private async Task RefreshAsync()
    {
        await CheckAsync();
        IsRefreshing = false;
    }

    [RelayCommand]
    private async Task ApplyAsync()
    {
        var name = StoreName.Trim();
        if (name.Length is < 4 or > 70)
        {
            ErrorKey = "ErrorBadStoreName";
            return;
        }

        await RunAsync(async () =>
        {
            if (Store is null)
                await stores.CreateAsync(name);
            else
                await stores.RenameAsync(name);
            await LoadStoreAsync();
        });
    }

    [RelayCommand]
    private void Logout()
    {
        session.Logout();
        navigator.ShowAuth();
    }

    private async Task LoadStoreAsync()
    {
        var user = await session.RefreshUserAsync();
        var store = await stores.GetMineAsync();
        if (user.Role == UserRole.Seller && store?.Status == StoreStatus.Active)
        {
            navigator.ShowMain();
            return;
        }

        Store = store;
        IsLoaded = true;
        if (StoreName.Length == 0)
            StoreName = store?.Name ?? "";
    }
}
