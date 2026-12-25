using Shopium.WPF.Localization;
using Shopium.WPF.Models;
using Shopium.WPF.Services;
using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Media;

namespace Shopium.WPF.ViewModels;
public class SellerMainVM : VM
{
    #region Privates

    private const int PageSize = 20;
    private string _activeSection = "shop";

    private bool _productsLoading;
    private int _productsRequestId;
    private int _productsOffset;
    private bool _productsHasMore;
    private string _productStatus = "";

    private bool _ordersLoading;
    private int _ordersRequestId;
    private int _ordersOffset;
    private bool _ordersHasMore;
    private string _orderStatus = "all";

    private string? _shopAvatarBase64;
    private bool _shopAvatarChanged;

    private ProductItem? _editingProduct;
    private bool _productModalIsNew;

    #endregion

    #region Collections

    public ObservableCollection<ProductItem> Products { get; } = [];
    public ObservableCollection<OrderItem> Orders { get; } = [];
    public ObservableCollection<string> ProductImages { get; } = [];

    #endregion

    #region Commands

    public ButtonCommand TopHeadCommand => new(TopHeadFuncs);
    public ButtonCommand RunChecked => new(OnNavChecked);
    public ButtonCommand RunSearchCommand => new(async _ => await SearchAsync());
    public ButtonCommand ProductFilterCheck => new(async p =>
    {
        _productStatus = p?.ToString() ?? "";
        await LoadProductsAsync(true);
    });
    public ButtonCommand OrderFilterCheck => new(async p =>
    {
        _orderStatus = p?.ToString() ?? "all";
        await LoadOrdersAsync(true);
    });
    public ButtonCommand LoadMoreProducts => new(async _ => await LoadProductsAsync(false));
    public ButtonCommand LoadMoreOrders => new(async _ => await LoadOrdersAsync(false));

    public ButtonCommand SaveShopCommand => new(OnSaveShop);
    public ButtonCommand BrowseShopAvatarCommand => new(OnBrowseShopAvatar);

    public ButtonCommand AddProductCommand => new(OnAddProduct);
    public ButtonCommand EditProductCommand => new(OnEditProduct);
    public ButtonCommand CloseProductModalCommand => new(_ => CloseProductModal());
    public ButtonCommand SaveProductCommand => new(OnSaveProduct);
    public ButtonCommand SubmitProductCommand => new(OnSubmitProduct);
    public ButtonCommand BrowseProductImagesCommand => new(OnBrowseProductImages);
    public ButtonCommand RemoveProductImageCommand => new(OnRemoveProductImage);
    public ButtonCommand ProductActionCommand => new(OnProductAction);

    public ButtonCommand OrderActionCommand => new(OnOrderAction);

    #endregion

    #region Properties

    private string _title = "Мой магазин";
    public string Title
    {
        get => _title;
        private set { _title = value; Notify(nameof(Title)); }
    }

    private string _searchText = "";
    public string SearchText
    {
        get => _searchText;
        set
        {
            if (_searchText == value) return;
            _searchText = value ?? "";
            Notify(nameof(SearchText));
        }
    }

    private string _statusText = "";
    public string StatusText
    {
        get => _statusText;
        private set { _statusText = value; Notify(nameof(StatusText)); }
    }

    // Shop
    private int? _shopId;
    public int? ShopId
    {
        get => _shopId;
        private set { _shopId = value; Notify(nameof(ShopId)); }
    }

    private string _shopName = "Мой магазин";
    public string ShopName
    {
        get => _shopName;
        private set { _shopName = value; Notify(nameof(ShopName)); Notify(nameof(ShopInitial)); }
    }

    public string ShopInitial => (ShopName.Length > 0 ? ShopName[..1] : "?").ToUpperInvariant();

    private string _shopAvatar = "";
    public string ShopAvatar
    {
        get => _shopAvatar;
        private set { _shopAvatar = value; Notify(nameof(ShopAvatar)); }
    }

    private string _shopStatus = "none";
    public string ShopStatus
    {
        get => _shopStatus;
        private set
        {
            _shopStatus = value;
            Notify(nameof(ShopStatus));
            Notify(nameof(ShopStatusLabel));
            UpdateVisibilities();
        }
    }

    public string ShopStatusLabel => ShopStatus switch
    {
        "pending" => "На модерации",
        "active" => "Активен",
        "blocked" => "Заблокирован",
        "none" => "Нет магазина",
        _ => ShopStatus
    };

    private string _shopFormName = "";
    public string ShopFormName
    {
        get => _shopFormName;
        set
        {
            if (_shopFormName == value) return;
            _shopFormName = value ?? "";
            Notify(nameof(ShopFormName));
        }
    }

    // Product modal
    private string _productModalTitle = "Новый товар";
    public string ProductModalTitle
    {
        get => _productModalTitle;
        private set { _productModalTitle = value; Notify(nameof(ProductModalTitle)); }
    }

    private string _productFormTitle = "";
    public string ProductFormTitle
    {
        get => _productFormTitle;
        set
        {
            if (_productFormTitle == value) return;
            _productFormTitle = value ?? "";
            Notify(nameof(ProductFormTitle));
        }
    }

    private string _productFormDescription = "";
    public string ProductFormDescription
    {
        get => _productFormDescription;
        set
        {
            if (_productFormDescription == value) return;
            _productFormDescription = value ?? "";
            Notify(nameof(ProductFormDescription));
        }
    }

    private decimal _productFormPrice;
    public decimal ProductFormPrice
    {
        get => _productFormPrice;
        set
        {
            if (_productFormPrice == value) return;
            _productFormPrice = value;
            Notify(nameof(ProductFormPrice));
        }
    }

    private int _productFormStock;
    public int ProductFormStock
    {
        get => _productFormStock;
        set
        {
            if (_productFormStock == value) return;
            _productFormStock = value;
            Notify(nameof(ProductFormStock));
        }
    }

    private string _productFormStatus = "draft";
    public string ProductFormStatus
    {
        get => _productFormStatus;
        private set { _productFormStatus = value; Notify(nameof(ProductFormStatus)); }
    }

    // Visibilities
    private Visibility _shopSectionVisibility = Visibility.Visible;
    public Visibility ShopSectionVisibility
    {
        get => _shopSectionVisibility;
        private set { _shopSectionVisibility = value; Notify(nameof(ShopSectionVisibility)); }
    }

    private Visibility _shopCreateFormVisibility = Visibility.Collapsed;
    public Visibility ShopCreateFormVisibility
    {
        get => _shopCreateFormVisibility;
        private set { _shopCreateFormVisibility = value; Notify(nameof(ShopCreateFormVisibility)); }
    }

    private Visibility _shopEditFormVisibility = Visibility.Collapsed;
    public Visibility ShopEditFormVisibility
    {
        get => _shopEditFormVisibility;
        private set { _shopEditFormVisibility = value; Notify(nameof(ShopEditFormVisibility)); }
    }

    private Visibility _lockVisibility = Visibility.Collapsed;
    public Visibility LockVisibility
    {
        get => _lockVisibility;
        private set { _lockVisibility = value; Notify(nameof(LockVisibility)); }
    }

    private Visibility _productsSectionVisibility = Visibility.Collapsed;
    public Visibility ProductsSectionVisibility
    {
        get => _productsSectionVisibility;
        private set { _productsSectionVisibility = value; Notify(nameof(ProductsSectionVisibility)); }
    }

    private Visibility _ordersSectionVisibility = Visibility.Collapsed;
    public Visibility OrdersSectionVisibility
    {
        get => _ordersSectionVisibility;
        private set { _ordersSectionVisibility = value; Notify(nameof(OrdersSectionVisibility)); }
    }

    private Visibility _productsEmptyVisibility = Visibility.Collapsed;
    public Visibility ProductsEmptyVisibility
    {
        get => _productsEmptyVisibility;
        private set { _productsEmptyVisibility = value; Notify(nameof(ProductsEmptyVisibility)); }
    }

    private Visibility _ordersEmptyVisibility = Visibility.Collapsed;
    public Visibility OrdersEmptyVisibility
    {
        get => _ordersEmptyVisibility;
        private set { _ordersEmptyVisibility = value; Notify(nameof(OrdersEmptyVisibility)); }
    }

    private Visibility _productsLoadMoreVisibility = Visibility.Collapsed;
    public Visibility ProductsLoadMoreVisibility
    {
        get => _productsLoadMoreVisibility;
        private set { _productsLoadMoreVisibility = value; Notify(nameof(ProductsLoadMoreVisibility)); }
    }

    private Visibility _ordersLoadMoreVisibility = Visibility.Collapsed;
    public Visibility OrdersLoadMoreVisibility
    {
        get => _ordersLoadMoreVisibility;
        private set { _ordersLoadMoreVisibility = value; Notify(nameof(OrdersLoadMoreVisibility)); }
    }

    private Visibility _productModalVisibility = Visibility.Collapsed;
    public Visibility ProductModalVisibility
    {
        get => _productModalVisibility;
        private set { _productModalVisibility = value; Notify(nameof(ProductModalVisibility)); }
    }

    private Visibility _submitButtonVisibility = Visibility.Collapsed;
    public Visibility SubmitButtonVisibility
    {
        get => _submitButtonVisibility;
        private set { _submitButtonVisibility = value; Notify(nameof(SubmitButtonVisibility)); }
    }

    #endregion

    #region Constructor

    public SellerMainVM()
    {
        ApplyShopFromUser();
        UpdateVisibilities();

        if (ShopStatus == "active")
        {
            _ = LoadProductsAsync(true);
        }
    }
    private void ApplyShopFromUser()
    {
        var seller = AppState.CurrentUser?.Seller;
        if (seller == null)
        {
            ShopStatus = "none";
            ShopName = "Мой магазин";
            ShopFormName = "";
            return;
        }

        ShopId = seller.Id;
        ShopName = string.IsNullOrWhiteSpace(seller.StoreName) ? "Мой магазин" : seller.StoreName;
        ShopAvatar = seller.Avatar ?? "";
        ShopStatus = seller.Status;
        ShopFormName = ShopName;
    }
    private async Task InitializeAsync()
    {
        await LoadShopInfoAsync();
        UpdateVisibilities();

        if (ShopStatus == "active")
        {
            _ = LoadProductsAsync(true);
        }
    }

    #endregion

    #region Load Shop Info

    private async Task LoadShopInfoAsync()
    {
        var token = AppState.CurrentUser?.Token ?? "";
        if (string.IsNullOrEmpty(token))
        {
            ShopStatus = "none";
            return;
        }

        try
        {
            // ВНИМАНИЕ: Этот endpoint нужно добавить в backend!
            var response = await Api.PostAsync("seller_info", new { token });

            if (!IsOk(response))
            {
                ShopStatus = "none";
                return;
            }

            if (response.TryGetProperty("seller", out var sellerEl) &&
                sellerEl.ValueKind != JsonValueKind.Null)
            {
                if (sellerEl.TryGetProperty("id", out var idEl) && idEl.TryGetInt32(out var sid))
                    ShopId = sid;

                if (sellerEl.TryGetProperty("store_name", out var nameEl) && nameEl.ValueKind == JsonValueKind.String)
                    ShopName = nameEl.GetString() ?? "Мой магазин";

                if (sellerEl.TryGetProperty("avatar", out var avatarEl) && avatarEl.ValueKind == JsonValueKind.String)
                    ShopAvatar = avatarEl.GetString() ?? "";

                if (sellerEl.TryGetProperty("status", out var statusEl) && statusEl.ValueKind == JsonValueKind.String)
                    ShopStatus = statusEl.GetString() ?? "none";

                ShopFormName = ShopName;
            }
            else
            {
                ShopStatus = "none";
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[seller_info] {ex}");
            ShopStatus = "none";
        }
    }

    #endregion

    #region Navigation

    private void TopHeadFuncs(object? par)
    {
        switch (par?.ToString())
        {
            case "ProfileButton":
                Debug.WriteLine("qw");
                ShowStub(LocalizationManager.Instance["Menu.Profile"]);
                break;
        }
    }

    private async void OnNavChecked(object? parameter)
    {
        var mode = parameter?.ToString() ?? "";
        switch (mode)
        {
            case "NavShop":
                SwitchSection("shop", "Мой магазин");
                break;
            case "NavProducts":
                SwitchSection("products", "Мои товары");
                if (ShopStatus == "active") await LoadProductsAsync(true);
                break;
            case "NavOrders":
                SwitchSection("orders", "Заказы магазина");
                if (ShopStatus == "active") await LoadOrdersAsync(true);
                break;
        }
    }

    private void SwitchSection(string section, string title)
    {
        _activeSection = section;
        SearchText = "";
        Title = title;
        StatusText = "";
        CloseProductModal();
        UpdateVisibilities();
    }

    #endregion

    #region Search

    private async Task SearchAsync()
    {
        if (ShopStatus != "active") return;
        if (_activeSection == "products")
            await LoadProductsAsync(true);
        else if (_activeSection == "orders")
            await LoadOrdersAsync(true);
    }

    #endregion

    #region Shop

    private void OnBrowseShopAvatar(object? parameter)
    {
        var dialog = new Microsoft.Win32.OpenFileDialog
        {
            Title = "Выберите аватар",
            Filter = "Изображения|*.png;*.jpg;*.jpeg;*.webp",
            Multiselect = false
        };
        if (dialog.ShowDialog() != true) return;

        try
        {
            var bytes = File.ReadAllBytes(dialog.FileName);
            if (bytes.Length > 5 * 1024 * 1024)
            {
                MessageBox.Show("Файл больше 5 МБ", "Аватар", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }
            _shopAvatarBase64 = Convert.ToBase64String(bytes);
            _shopAvatarChanged = true;
            ShopAvatar = "data:image/png;base64," + _shopAvatarBase64;
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[Shop avatar] {ex}");
        }
    }

    private async void OnSaveShop(object? parameter)
    {
        var storeName = (ShopFormName ?? "").Trim();
        if (string.IsNullOrEmpty(storeName))
        {
            MessageBox.Show("Введите название магазина", "Магазин", MessageBoxButton.OK, MessageBoxImage.Information);
            return;
        }
        if (storeName.Length < 4 || storeName.Length > 70)
        {
            MessageBox.Show("Название должно быть от 4 до 70 символов", "Магазин", MessageBoxButton.OK, MessageBoxImage.Information);
            return;
        }

        var token = AppState.CurrentUser?.Token ?? "";
        var isCreate = ShopStatus == "none";

        try
        {
            var payload = new Dictionary<string, object?>
            {
                ["mode"] = isCreate ? "seller_create" : "seller_update",
                ["token"] = token,
                ["store_name"] = storeName
            };

            var response = await Api.PostAsync(payload["mode"]!.ToString()!, payload
                .Where(kv => kv.Key != "mode")
                .ToDictionary(kv => kv.Key, kv => kv.Value!));

            if (!IsOk(response))
            {
                ShowApiError(response, "Не удалось сохранить магазин");
                return;
            }

            // Get new seller ID if created
            if (isCreate && response.TryGetProperty("seller", out var sellerEl) &&
                sellerEl.TryGetProperty("id", out var idEl) && idEl.TryGetInt32(out var sid))
            {
                ShopId = sid;
            }

            // Upload avatar if changed
            if (_shopAvatarChanged && _shopAvatarBase64 != null && ShopId.HasValue)
            {
                var avatarResponse = await Api.PostAsync("seller_avatar", new
                {
                    token,
                    sid = ShopId.Value,
                    avatar = _shopAvatarBase64
                });
                if (!IsOk(avatarResponse))
                {
                    MessageBox.Show("Магазин сохранён, но аватар загрузить не удалось", "Аватар", MessageBoxButton.OK, MessageBoxImage.Warning);
                }
                _shopAvatarChanged = false;
                _shopAvatarBase64 = null;
            }

            ShopName = storeName;

            if (isCreate)
            {
                ShopStatus = "pending";
                MessageBox.Show("Магазин создан и отправлен на модерацию", "Магазин", MessageBoxButton.OK, MessageBoxImage.Information);
            }
            else
            {
                MessageBox.Show("Магазин обновлён", "Магазин", MessageBoxButton.OK, MessageBoxImage.Information);
                await LoadShopInfoAsync();
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[Shop save] {ex}");
            MessageBox.Show("Ошибка сети", "Магазин", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    #endregion

    #region Products

    private async Task LoadProductsAsync(bool reset)
    {
        if (_productsLoading && !reset) return;

        var requestId = ++_productsRequestId;
        _productsLoading = true;

        if (reset)
        {
            _productsOffset = 0;
            _productsHasMore = false;
            Products.Clear();
            ProductsEmptyVisibility = Visibility.Collapsed;
            ProductsLoadMoreVisibility = Visibility.Collapsed;
            StatusText = "Загрузка…";
        }

        try
        {
            var payload = new Dictionary<string, object?>
            {
                ["mode"] = "products",
                ["token"] = AppState.CurrentUser?.Token ?? "",
                ["sid"] = ShopId,
                ["prompt"] = SearchText ?? "",
                ["status"] = string.IsNullOrEmpty(_productStatus) ? null : _productStatus,
                ["limit"] = PageSize,
                ["offset"] = _productsOffset
            };

            var response = await Api.PostAsync("products", payload
                .Where(kv => kv.Value != null)
                .ToDictionary(kv => kv.Key, kv => kv.Value!));

            if (requestId != _productsRequestId || _activeSection != "products") return;

            if (!IsOk(response))
            {
                ShowApiError(response, "Не удалось загрузить товары");
                if (reset) StatusText = "";
                return;
            }

            var added = 0;
            if (response.TryGetProperty("products", out var arr) && arr.ValueKind == JsonValueKind.Array)
            {
                foreach (var element in arr.EnumerateArray())
                {
                    Products.Add(ParseProduct(element));
                    added++;
                }
            }

            _productsOffset += added;
            _productsHasMore = added >= PageSize;
            StatusText = Products.Count > 0 ? $"Показано: {Products.Count}" : "";
            ProductsEmptyVisibility = Products.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
            ProductsLoadMoreVisibility = _productsHasMore ? Visibility.Visible : Visibility.Collapsed;
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[Products load] {ex}");
            if (requestId == _productsRequestId)
                StatusText = "Ошибка загрузки товаров";
        }
        finally
        {
            if (requestId == _productsRequestId)
                _productsLoading = false;
        }
    }

    private static ProductItem ParseProduct(JsonElement element)
    {
        var item = new ProductItem();
        if (element.TryGetProperty("id", out var id) && id.TryGetInt32(out var idValue))
            item.Id = idValue;
        if (element.TryGetProperty("title", out var title) && title.ValueKind == JsonValueKind.String)
            item.Title = title.GetString() ?? "";
        if (element.TryGetProperty("description", out var desc) && desc.ValueKind == JsonValueKind.String)
            item.Description = desc.GetString() ?? "";
        if (element.TryGetProperty("images", out var images))
            item.Images = ParseImages(images);
        if (element.TryGetProperty("stock", out var stock))
        {
            if (stock.ValueKind == JsonValueKind.Number && stock.TryGetInt32(out var st))
                item.Stock = st;
            else if (stock.ValueKind == JsonValueKind.String && int.TryParse(stock.GetString(), out var sts))
                item.Stock = sts;
        }

        decimal price = 0;
        if (element.TryGetProperty("price", out var priceEl))
        {
            if (priceEl.ValueKind == JsonValueKind.Number && priceEl.TryGetDecimal(out var p))
                price = p;
            else if (priceEl.ValueKind == JsonValueKind.String &&
                        decimal.TryParse(priceEl.GetString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var ps))
                price = ps;
        }
        item.Price = price;
        item.PriceText = CurrencyManager.Instance.Format(price);

        if (element.TryGetProperty("status", out var status) && status.ValueKind == JsonValueKind.String)
            item.Status = status.GetString() ?? "";

        item.StatusLabel = item.Status switch
        {
            "draft" => "Черновик",
            "pending" => "На проверке",
            "active" => "Активен",
            "blocked" => "Заблокирован",
            "archived" => "Архивирован",
            _ => item.Status
        };

        item.Actions = BuildProductActions(item);

        return item;
    }

    private static List<string> ParseImages(JsonElement images)
    {
        var result = new List<string>();
        if (images.ValueKind == JsonValueKind.Array)
        {
            foreach (var image in images.EnumerateArray())
            {
                if (image.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(image.GetString()))
                    result.Add(image.GetString()!);
            }
            return result;
        }
        return result;
    }

    private static List<ActionItem> BuildProductActions(ProductItem product)
    {
        var list = new List<ActionItem>();

        if (product.Status == "pending") return list; // No actions for pending

        if (product.Status == "active")
        {
            list.Add(CreateProductAction(product, "archive", "В архив", ActionKind.Warning));
        }
        else if (product.Status == "archived")
        {
            list.Add(CreateProductAction(product, "unarchive", "Разархивировать", ActionKind.Success));
        }

        list.Add(CreateProductAction(product, "delete", "Удалить", ActionKind.Danger));

        return list;
    }

    private static ActionItem CreateProductAction(ProductItem row, string action, string label, ActionKind kind)
    {
        var (background, foreground) = kind switch
        {
            ActionKind.Success => (Color.FromArgb(0x26, 0x2E, 0xCC, 0x71), Color.FromRgb(0x1E, 0x6B, 0x32)),
            ActionKind.Danger => (Color.FromArgb(0x1F, 0xE7, 0x4C, 0x3C), Color.FromRgb(0xC0, 0x39, 0x2B)),
            ActionKind.Warning => (Color.FromArgb(0x26, 0xF5, 0x9E, 0x0B), Color.FromRgb(0xB4, 0x53, 0x09)),
            ActionKind.Info => (Color.FromArgb(0x26, 0x3B, 0x82, 0xF6), Color.FromRgb(0x1D, 0x4E, 0xD8)),
            _ => (Color.FromArgb(0x26, 0x83, 0x83, 0x83), Color.FromRgb(0x6C, 0x75, 0x7D))
        };

        return new ActionItem
        {
            Row = row,
            Action = action,
            Label = label,
            BackgroundBrush = new SolidColorBrush(background),
            ForegroundBrush = new SolidColorBrush(foreground)
        };
    }

    private void OnAddProduct(object? parameter)
    {
        _editingProduct = null;
        _productModalIsNew = true;
        ProductModalTitle = "Новый товар";
        ProductFormTitle = "";
        ProductFormDescription = "";
        ProductFormPrice = 0;
        ProductFormStock = 0;
        ProductFormStatus = "draft";
        ProductImages.Clear();
        SubmitButtonVisibility = Visibility.Collapsed;
        ProductModalVisibility = Visibility.Visible;
    }

    private void OnEditProduct(object? parameter)
    {
        if (parameter is not ProductItem product) return;
        if (product.Status == "pending")
        {
            MessageBox.Show("Товар на проверке — редактирование недоступно", "Редактирование", MessageBoxButton.OK, MessageBoxImage.Information);
            return;
        }

        _editingProduct = product;
        _productModalIsNew = false;
        ProductModalTitle = "Редактировать товар";
        ProductFormTitle = product.Title;
        ProductFormDescription = product.Description;
        ProductFormPrice = product.Price;
        ProductFormStock = product.Stock;
        ProductFormStatus = product.Status;
        ProductImages.Clear();
        if (product.Images != null)
        {
            foreach (var img in product.Images)
                ProductImages.Add(img);
        }

        var canSubmit = product.Status == "draft";
        SubmitButtonVisibility = canSubmit ? Visibility.Visible : Visibility.Collapsed;
        ProductModalVisibility = Visibility.Visible;
    }

    private void CloseProductModal()
    {
        ProductModalVisibility = Visibility.Collapsed;
        _editingProduct = null;
        ProductImages.Clear();
    }

    private void OnBrowseProductImages(object? parameter)
    {
        if (_productModalIsNew && _editingProduct == null)
        {
            MessageBox.Show("Сначала сохраните товар, затем загрузите изображения", "Изображения", MessageBoxButton.OK, MessageBoxImage.Information);
            return;
        }

        var dialog = new Microsoft.Win32.OpenFileDialog
        {
            Title = "Выберите изображения",
            Filter = "Изображения|*.png;*.jpg;*.jpeg;*.webp",
            Multiselect = true
        };
        if (dialog.ShowDialog() != true) return;

        foreach (var file in dialog.FileNames)
        {
            try
            {
                var bytes = File.ReadAllBytes(file);
                if (bytes.Length > 5 * 1024 * 1024)
                {
                    MessageBox.Show($"Файл {Path.GetFileName(file)} больше 5 МБ", "Изображения", MessageBoxButton.OK, MessageBoxImage.Warning);
                    continue;
                }
                var base64 = Convert.ToBase64String(bytes);
                var dataUrl = "data:image/png;base64," + base64;
                ProductImages.Add(dataUrl);
            }
            catch (Exception ex)
            {
                Debug.WriteLine($"[Product image] {ex}");
            }
        }
    }

    private void OnRemoveProductImage(object? parameter)
    {
        if (parameter is not string image) return;
        if (ProductImages.Contains(image))
            ProductImages.Remove(image);
    }

    private async void OnSaveProduct(object? parameter)
    {
        var title = (ProductFormTitle ?? "").Trim();
        if (string.IsNullOrEmpty(title))
        {
            MessageBox.Show("Введите название товара", "Товар", MessageBoxButton.OK, MessageBoxImage.Information);
            return;
        }
        if (ProductFormPrice <= 0)
        {
            MessageBox.Show("Укажите корректную цену", "Товар", MessageBoxButton.OK, MessageBoxImage.Information);
            return;
        }
        if (ProductFormStock <= 0)
        {
            MessageBox.Show("Укажите количество на складе", "Товар", MessageBoxButton.OK, MessageBoxImage.Information);
            return;
        }

        var token = AppState.CurrentUser?.Token ?? "";

        try
        {
            var response = await Api.PostAsync("seller_save", new
            {
                token,
                pid = _productModalIsNew ? (int?)null : _editingProduct?.Id,
                title,
                description = (ProductFormDescription ?? "").Trim(),
                price = ProductFormPrice,
                stock = ProductFormStock
            });

            if (!IsOk(response))
            {
                ShowApiError(response, "Не удалось сохранить товар");
                return;
            }

            int pid = _editingProduct?.Id ?? 0;
            if (response.TryGetProperty("pid", out var pidEl) && pidEl.TryGetInt32(out var newPid))
                pid = newPid;

            // Upload new images
            foreach (var img in ProductImages)
            {
                if (!img.StartsWith("data:", StringComparison.OrdinalIgnoreCase)) continue;
                try
                {
                    await Api.PostAsync("product_image", new
                    {
                        token,
                        pid,
                        image = img
                    });
                }
                catch (Exception ex)
                {
                    Debug.WriteLine($"[product_image] {ex}");
                }
            }

            CloseProductModal();
            await LoadProductsAsync(true);
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[seller_save] {ex}");
            MessageBox.Show("Ошибка сети", "Товар", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private async void OnSubmitProduct(object? parameter)
    {
        if (_editingProduct == null || _editingProduct.Id <= 0)
        {
            MessageBox.Show("Сначала сохраните товар", "Товар", MessageBoxButton.OK, MessageBoxImage.Information);
            return;
        }

        try
        {
            var response = await Api.PostAsync("seller_submit", new
            {
                token = AppState.CurrentUser?.Token ?? "",
                pid = _editingProduct.Id
            });

            if (IsOk(response))
            {
                CloseProductModal();
                await LoadProductsAsync(true);
            }
            else
            {
                ShowApiError(response, "Не удалось отправить на проверку");
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[seller_submit] {ex}");
            MessageBox.Show("Ошибка сети", "Товар", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private async void OnProductAction(object? parameter)
    {
        if (parameter is not ActionItem action) return;
        var row = action.Row as ProductItem;
        if (row == null) return;

        if (action.Action == "edit")
        {
            OnEditProduct(row);
            return;
        }

        if (action.Action == "delete")
        {
            if (MessageBox.Show("Удалить товар? Действие необратимо.", "Удаление товара",
                    MessageBoxButton.YesNo, MessageBoxImage.Warning) != MessageBoxResult.Yes)
                return;
        }

        var config = new Dictionary<string, (string mode, string success, string error)>
        {
            ["archive"] = ("seller_archive", "Товар перемещён в архив", "Не удалось архивировать"),
            ["unarchive"] = ("seller_unarchive", "Товар возвращён из архива", "Не удалось разархивировать"),
            ["delete"] = ("seller_delete", "Товар удалён", "Не удалось удалить товар")
        };

        if (!config.TryGetValue(action.Action, out var cfg)) return;

        try
        {
            var response = await Api.PostAsync(cfg.mode, new
            {
                token = AppState.CurrentUser?.Token ?? "",
                pid = row.Id
            });

            if (IsOk(response))
            {
                StatusText = cfg.success;
                await LoadProductsAsync(true);
            }
            else
            {
                ShowApiError(response, cfg.error);
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[{cfg.mode}] {ex}");
            MessageBox.Show("Ошибка сети", "Товар", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    #endregion

    #region Orders

    private async Task LoadOrdersAsync(bool reset)
    {
        if (_ordersLoading && !reset) return;

        var requestId = ++_ordersRequestId;
        _ordersLoading = true;

        if (reset)
        {
            _ordersOffset = 0;
            _ordersHasMore = false;
            Orders.Clear();
            OrdersEmptyVisibility = Visibility.Collapsed;
            OrdersLoadMoreVisibility = Visibility.Collapsed;
            StatusText = "Загрузка…";
        }
        JsonElement response = new();
        try
        {
            var payload = new Dictionary<string, object?>
            {
                ["mode"] = "orders",
                ["token"] = AppState.CurrentUser?.Token ?? "",
                ["sid"] = ShopId,
                ["status"] = _orderStatus == "all" ? null : _orderStatus,
                ["prompt"] = SearchText ?? "",
                ["limit"] = PageSize,
                ["offset"] = _ordersOffset
            };

            //response = await Api.PostAsync("orders", payload
            //    .Where(kv => kv.Value != null)
            //    .ToDictionary(kv => kv.Key, kv => kv.Value!));
            
            foreach(var item in payload)
            {
                Debug.WriteLine(item);
            }
            response = Api.Post("orders", payload
                .Where(kv => kv.Value != null)
                .ToDictionary(kv => kv.Key, kv => kv.Value!));

            if (requestId != _ordersRequestId || _activeSection != "orders") return;

            if (!IsOk(response))
            {
                ShowApiError(response, "Не удалось загрузить заказы");
                if (reset) StatusText = "";
                return;
            }

            var added = 0;
            if (response.TryGetProperty("orders", out var arr) && arr.ValueKind == JsonValueKind.Array)
            {
                foreach (var element in arr.EnumerateArray())
                {
                    Orders.Add(ParseOrder(element));
                    added++;
                }
            }

            _ordersOffset += added;
            _ordersHasMore = added >= PageSize;
            StatusText = Orders.Count > 0 ? $"Показано: {Orders.Count}" : "";
            OrdersEmptyVisibility = Orders.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
            OrdersLoadMoreVisibility = _ordersHasMore ? Visibility.Visible : Visibility.Collapsed;
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[Orders load] ERROR: ({ex})\n");
            if (requestId == _ordersRequestId)
                StatusText = "Ошибка загрузки заказов";
        }
        finally
        {
            Debug.WriteLine($"[Orders load] RESP: ({response})");
            if (requestId == _ordersRequestId)
                _ordersLoading = false;
        }
    }

    private static OrderItem ParseOrder(JsonElement element)
    {
        var item = new OrderItem();
        if (element.TryGetProperty("id", out var id) && id.TryGetInt32(out var idValue))
            item.Id = idValue;
        if (element.TryGetProperty("status", out var status) && status.ValueKind == JsonValueKind.String)
            item.Status = status.GetString() ?? "";
        if (element.TryGetProperty("address", out var addr) && addr.ValueKind == JsonValueKind.String)
            item.Address = addr.GetString() ?? "";
        if (element.TryGetProperty("create", out var create) && create.ValueKind == JsonValueKind.String &&
            DateTime.TryParse(create.GetString(), CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var created))
            item.Create = created;

        decimal total = 0;
        if (element.TryGetProperty("price", out var priceEl))
        {
            if (priceEl.ValueKind == JsonValueKind.Number && priceEl.TryGetDecimal(out var p))
                total = p;
            else if (priceEl.ValueKind == JsonValueKind.String &&
                        decimal.TryParse(priceEl.GetString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var ps))
                total = ps;
        }
        item.TotalText = CurrencyManager.Instance.Format(total);

        // Buyer
        item.BuyerName = "—";
        if (element.TryGetProperty("user", out var userEl) && userEl.ValueKind == JsonValueKind.Object)
        {
            if (userEl.TryGetProperty("username", out var un) && un.ValueKind == JsonValueKind.String)
                item.BuyerName = un.GetString() ?? "—";
            if (userEl.TryGetProperty("avatar", out var ua) && ua.ValueKind == JsonValueKind.String)
                item.BuyerAvatar = ua.GetString() ?? "";
        }

        // Product
        if (element.TryGetProperty("product", out var prodEl) && prodEl.ValueKind == JsonValueKind.Object)
        {
            if (prodEl.TryGetProperty("title", out var pt) && pt.ValueKind == JsonValueKind.String)
                item.ItemsText = pt.GetString() ?? "—";
        }

        item.StatusLabel = item.Status switch
        {
            "created" => "Новый",
            "sent" => "Отправлен",
            "delivered" => "Доставлен",
            "cancelled" => "Отменён",
            _ => item.Status
        };

        item.Actions = BuildOrderActions(item);

        return item;
    }

    private static List<ActionItem> BuildOrderActions(OrderItem order)
    {
        var list = new List<ActionItem>();
        if (order.Status == "created")
        {
            list.Add(CreateOrderAction(order, "send", "Отправить", ActionKind.Info));
            list.Add(CreateOrderAction(order, "cancel", "Отменить", ActionKind.Danger));
        }
        else if (order.Status == "sent")
        {
            list.Add(CreateOrderAction(order, "deliver", "Доставить", ActionKind.Success));
            list.Add(CreateOrderAction(order, "cancel", "Отменить", ActionKind.Danger));
        }
        return list;
    }

    private static ActionItem CreateOrderAction(OrderItem row, string action, string label, ActionKind kind)
    {
        var (background, foreground) = kind switch
        {
            ActionKind.Success => (Color.FromArgb(0x26, 0x2E, 0xCC, 0x71), Color.FromRgb(0x1E, 0x6B, 0x32)),
            ActionKind.Danger => (Color.FromArgb(0x1F, 0xE7, 0x4C, 0x3C), Color.FromRgb(0xC0, 0x39, 0x2B)),
            ActionKind.Warning => (Color.FromArgb(0x26, 0xF5, 0x9E, 0x0B), Color.FromRgb(0xB4, 0x53, 0x09)),
            ActionKind.Info => (Color.FromArgb(0x26, 0x3B, 0x82, 0xF6), Color.FromRgb(0x1D, 0x4E, 0xD8)),
            _ => (Color.FromArgb(0x26, 0x83, 0x83, 0x83), Color.FromRgb(0x6C, 0x75, 0x7D))
        };

        return new ActionItem
        {
            Row = row,
            Action = action,
            Label = label,
            BackgroundBrush = new SolidColorBrush(background),
            ForegroundBrush = new SolidColorBrush(foreground)
        };
    }

    private async void OnOrderAction(object? parameter)
    {
        if (parameter is not ActionItem action) return;
        var row = action.Row as OrderItem;
        if (row == null) return;

        try
        {
            var response = await Api.PostAsync("seller_order", new
            {
                token = AppState.CurrentUser?.Token ?? "",
                oid = row.Id,
                action = action.Action
            });

            if (IsOk(response))
            {
                StatusText = "Статус заказа обновлён";
                await LoadOrdersAsync(true);
            }
            else
            {
                ShowApiError(response, "Не удалось обновить статус");
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"[seller_order] {ex}");
            MessageBox.Show("Ошибка сети", "Заказ", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    #endregion

    #region Visibility

    private void UpdateVisibilities()
    {
        var isNone = ShopStatus == "none";
        var isPending = ShopStatus == "pending";
        var isActive = ShopStatus == "active";

        ShopSectionVisibility = (_activeSection == "shop") ? Visibility.Visible : Visibility.Collapsed;
        ShopCreateFormVisibility = (isNone && _activeSection == "shop") ? Visibility.Visible : Visibility.Collapsed;
        ShopEditFormVisibility = (!isNone && _activeSection == "shop") ? Visibility.Visible : Visibility.Collapsed;

        LockVisibility = (isPending && _activeSection != "shop") ? Visibility.Visible : Visibility.Collapsed;

        ProductsSectionVisibility = (_activeSection == "products" && isActive) ? Visibility.Visible : Visibility.Collapsed;
        OrdersSectionVisibility = (_activeSection == "orders" && isActive) ? Visibility.Visible : Visibility.Collapsed;
    }

    #endregion

    #region Helpers

    private static bool IsOk(JsonElement response) =>
        response.ValueKind == JsonValueKind.Object &&
        response.TryGetProperty("ok", out var ok) &&
        ok.ValueKind == JsonValueKind.True;

    private static void ShowApiError(JsonElement response, string fallback)
    {
        var message = fallback;
        if (response.ValueKind == JsonValueKind.Object &&
            response.TryGetProperty("msg", out var msg) &&
            msg.ValueKind == JsonValueKind.String)
        {
            message += $": {msg.GetString()}";
        }
        MessageBox.Show(message, "Ошибка", MessageBoxButton.OK, MessageBoxImage.Error);
    }

    private void ShowStub(string caption) =>
        MessageBox.Show(LocalizationManager.Instance["Stub.NotImplemented"], caption,
            MessageBoxButton.OK, MessageBoxImage.Information);

    #endregion
}
public enum ActionKind
{
    Success,
    Danger,
    Warning,
    Info,
    Muted
}