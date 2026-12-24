using Shopium.ViewModels;

namespace Shopium.Views.Seller;

public partial class PendingPage : ContentPage
{
    public PendingPage(PendingViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((PendingViewModel)BindingContext).CheckCommand.Execute(null);
    }
}
