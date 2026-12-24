using Shopium.ViewModels;

namespace Shopium.Views.Seller;

public partial class DashboardPage : ContentPage
{
    public DashboardPage(DashboardViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((DashboardViewModel)BindingContext).LoadCommand.Execute(null);
    }
}