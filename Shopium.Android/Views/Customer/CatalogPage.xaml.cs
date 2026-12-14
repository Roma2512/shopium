using Shopium.ViewModels;

namespace Shopium.Views.Customer;

public partial class CatalogPage : ContentPage
{
    public CatalogPage(CatalogViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        _ = ((CatalogViewModel)BindingContext).EnsureLoadedAsync();
    }
}
