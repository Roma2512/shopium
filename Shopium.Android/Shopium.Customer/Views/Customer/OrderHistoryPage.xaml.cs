using Android.Content.PM;
using Shopium.ViewModels;

namespace Shopium.Views.Customer;

public partial class OrderHistoryPage : ContentPage
{
    public OrderHistoryPage(OrderHistoryViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((OrderHistoryViewModel)BindingContext).LoadCommand.Execute(null);
    }
}