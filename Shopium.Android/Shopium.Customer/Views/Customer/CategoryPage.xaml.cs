using Shopium.ViewModels;

namespace Shopium.Views.Customer;

public partial class CategoryPage : ContentPage
{
    public CategoryPage(CategoryViewModel viewModel)
    {
        InitializeComponent();
        BindingContext = viewModel;
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        ((CategoryViewModel)BindingContext).LoadCommand.Execute(null);
    }
}
