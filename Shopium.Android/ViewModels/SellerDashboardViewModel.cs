using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class SellerDashboardViewModel(SessionService session, IStoreService stores) : BaseViewModel
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(StatusMessage))]
    [NotifyPropertyChangedFor(nameof(IsInactive))]
    private Store? _store;

    public bool IsInactive => Store is { Status: not StoreStatus.Active };

    public string? StatusMessage =>
        Store is null ? null : LocalizationService.Instance[$"StoreStatus{Store.Status}"];

    protected override void OnLanguageChanged()
    {
        base.OnLanguageChanged();
        OnPropertyChanged(nameof(StatusMessage));
    }

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () =>
    {
        if (session.CurrentUser is { } user)
            Store = await stores.GetBySellerAsync(user.Id);
    });
}
