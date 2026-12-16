using Shopium.ViewModels;

namespace Shopium.Views.Customer;

public partial class StorePage : ContentPage
{
    public StorePage(StoreViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }
}
