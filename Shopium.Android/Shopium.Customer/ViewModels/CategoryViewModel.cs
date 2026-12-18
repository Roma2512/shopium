using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Models;
using Shopium.Services;

namespace Shopium.ViewModels;

public partial class CategoryViewModel(ICategoryService categoryService, INavigator navigator) : BaseViewModel
{
    [ObservableProperty]
    private IReadOnlyList<Category> _categories = [];

    [ObservableProperty]
    private Category? _selectedCategory;

    [RelayCommand]
    private Task LoadAsync() => RunAsync(async () =>
    {
        var all = new Category { Id = 0, Name = LocalizationService.Instance["AllCategories"] };
        Categories = [all, .. await categoryService.GetCategoriesAsync()];
    });

    partial void OnSelectedCategoryChanged(Category? value)
    {
        if (value is not null)
            _ = navigator.GoBackAsync(new Dictionary<string, object> { ["category"] = value });
    }
}
