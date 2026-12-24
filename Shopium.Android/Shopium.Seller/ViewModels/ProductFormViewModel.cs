using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Shopium.Helpers;
using Shopium.Models;
using Shopium.Services;
using System.Globalization;
using static Android.Util.EventLogTags;
using static Java.Util.Jar.Attributes;

namespace Shopium.ViewModels;

public partial class ProductFormViewModel(ISellerProductService products, INavigator navigator)
    : BaseViewModel, IQueryAttributable
{
    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsExisting), nameof(CanEdit), nameof(CanSubmit), nameof(CanArchive), nameof(CanUnarchive))]
    private Product? _product;

    [ObservableProperty]
    private string _name = "";

    [ObservableProperty]
    private string _description = "";

    [ObservableProperty]
    private string _price = "";

    [ObservableProperty]
    private string _stock = "";

    public bool IsExisting => Product is not null;
    public bool CanEdit => Product?.Status != ProductStatus.Blocked;
    public bool CanSubmit => Product?.Status == ProductStatus.Draft;
    public bool CanArchive => Product?.Status == ProductStatus.Active;
    public bool CanUnarchive => Product?.Status == ProductStatus.Archived;

    public void ApplyQueryAttributes(IDictionary<string, object> query)
    {
        if (Product is not null || !query.TryGetValue("product", out var value))
            return;

        Product = (Product)value;
        Name = Product.Name;
        Description = Product.Description;
        Price = Product.Price.ToString(CultureInfo.CurrentCulture);
        Stock = Product.Stock.ToString();
    }

    [RelayCommand]
    private async Task SaveAsync()
    {
        if (string.IsNullOrWhiteSpace(Name))
        {
            ErrorKey = "ErrorEmptyFields";
            return;
        }

        if (!PriceParser.TryParse(Price, out var price) || price is not (> 0 and <= 100_000_000))
        {
            ErrorKey = "ErrorBadPrice";
            return;
        }

        if (!int.TryParse(Stock, out var stock) || stock < 1)
        {
            ErrorKey = "ErrorBadStock";
            return;
        }

        await SendAsync(() => products.SaveAsync(new Product
        {
            Id = Product?.Id ?? 0,
            Name = Name.Trim(),
            Description = Description.Trim(),
            Price = price.Value,
            Stock = stock
        }));
    }

    [RelayCommand]
    private Task SubmitAsync() => SendAsync(() => products.SubmitAsync(Product!.Id));

    [RelayCommand]
    private Task ArchiveAsync() => SendAsync(() => products.ArchiveAsync(Product!.Id));

    [RelayCommand]
    private Task UnarchiveAsync() => SendAsync(() => products.UnarchiveAsync(Product!.Id));

    private Task SendAsync(Func<Task> send) => RunAsync(async () =>
    {
        await send();
        await navigator.GoToAsync("..");
    });
}