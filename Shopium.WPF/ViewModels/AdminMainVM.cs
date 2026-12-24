using Shopium.WPF.Localization;
using Shopium.WPF.Models;
using Shopium.WPF.Services;
using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Media;

namespace Shopium.WPF.ViewModels
{
    public class AdminMainVM : VM
    {
        #region Privates
        private const int PageSize = 20;
        private string _activeSection = "products";
        private bool _categoriesLoading;
        private bool _productsLoading;
        private int _categoriesRequestId;
        private int _productsRequestId;
        private int _categoriesOffset;
        private int _productsOffset;
        private bool _categoriesHasMore;
        private bool _productsHasMore;
        private string _productStatus = "";
        private CategoryItem? _editingCategory;
        #endregion

        #region Collections
        public ObservableCollection<CategoryItem> Categories { get; } = [];
        public ObservableCollection<ProductItem> Products { get; } = [];
        #endregion

        #region Commands
        public ButtonCommand TopHeadCommand => new(TopHeadFuncs);
        public ButtonCommand RunChecked => new ButtonCommand(OnNavChecked);
        public ButtonCommand RunSearchCommand => new ButtonCommand(async _ => await SearchAsync());
        public ButtonCommand FilterCheck => new ButtonCommand(async p =>
        {
            _productStatus = p?.ToString() ?? "";
            await LoadProductsAsync(true);
        });
        public ButtonCommand LoadMore => new ButtonCommand(async _ => await LoadMoreFunc());
        public ButtonCommand AddCategoryCommand => new ButtonCommand(OnAddCategory);
        public ButtonCommand EditCategoryCommand => new ButtonCommand(OnEditCategory);
        public ButtonCommand CancelEditCategoryCommand => new ButtonCommand(_ => CloseEditModal());
        public ButtonCommand SaveEditCategoryCommand => new ButtonCommand(OnSaveCategory);
        public ButtonCommand DeleteCategoryCommand => new ButtonCommand(OnDeleteCategory);
        #endregion

        #region Getters
        private string _title = "Все товары";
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

        private string _stubTitle = "";
        public string StubTitle
        {
            get => _stubTitle;
            private set { _stubTitle = value; Notify(nameof(StubTitle)); }
        }

        private string _categoryNewName = "";
        public string CategoryNewName
        {
            get => _categoryNewName;
            set
            {
                if (_categoryNewName == value) return;
                _categoryNewName = value ?? "";
                Notify(nameof(CategoryNewName));
            }
        }

        private string _editCategoryName = "";
        public string EditCategoryName
        {
            get => _editCategoryName;
            set
            {
                if (_editCategoryName == value) return;
                _editCategoryName = value ?? "";
                Notify(nameof(EditCategoryName));
            }
        }

        private Visibility _productsVisibility = Visibility.Visible;
        public Visibility ProductsVisibility
        {
            get => _productsVisibility;
            private set { _productsVisibility = value; Notify(nameof(ProductsVisibility)); }
        }

        private Visibility _filtersVisibility = Visibility.Visible;
        public Visibility FiltersVisibility
        {
            get => _filtersVisibility;
            private set { _filtersVisibility = value; Notify(nameof(FiltersVisibility)); }
        }

        private Visibility _categoriesVisibility = Visibility.Collapsed;
        public Visibility CategoriesVisibility
        {
            get => _categoriesVisibility;
            private set { _categoriesVisibility = value; Notify(nameof(CategoriesVisibility)); }
        }

        private Visibility _categoryAddVisibility = Visibility.Collapsed;
        public Visibility CategoryAddVisibility
        {
            get => _categoryAddVisibility;
            private set { _categoryAddVisibility = value; Notify(nameof(CategoryAddVisibility)); }
        }

        private Visibility _stubVisibility = Visibility.Collapsed;
        public Visibility StubVisibility
        {
            get => _stubVisibility;
            private set { _stubVisibility = value; Notify(nameof(StubVisibility)); }
        }

        private Visibility _productsEmptyVisibility = Visibility.Collapsed;
        public Visibility ProductsEmptyVisibility
        {
            get => _productsEmptyVisibility;
            private set { _productsEmptyVisibility = value; Notify(nameof(ProductsEmptyVisibility)); }
        }

        private Visibility _categoriesEmptyVisibility = Visibility.Collapsed;
        public Visibility CategoriesEmptyVisibility
        {
            get => _categoriesEmptyVisibility;
            private set { _categoriesEmptyVisibility = value; Notify(nameof(CategoriesEmptyVisibility)); }
        }

        private Visibility _loadMoreVisibility = Visibility.Collapsed;
        public Visibility LoadMoreVisibility
        {
            get => _loadMoreVisibility;
            private set { _loadMoreVisibility = value; Notify(nameof(LoadMoreVisibility)); }
        }

        private Visibility _editModalVisibility = Visibility.Collapsed;
        public Visibility EditModalVisibility
        {
            get => _editModalVisibility;
            private set { _editModalVisibility = value; Notify(nameof(EditModalVisibility)); }
        }
        #endregion

        #region Constructor
        public AdminMainVM()
        {
            _ = LoadProductsAsync(true);
        }
        #endregion

        #region Navigation
        private async void TopHeadFuncs(object? par)
        {
            switch (par.ToString())
            {
                case "ProfileButton":
                    Debug.WriteLine($"[TopHeadFuncs]: {par}");
                    break;
                case "MenuSettings":
                    Debug.WriteLine($"[TopHeadFuncs]: {par}");
                    break;

                case "MenuProfile":
                    Debug.WriteLine($"[TopHeadFuncs]: {par}");
                    ShowStub(LocalizationManager.Instance["Menu.Profile"]);
                    break;

                case "MenuLanguageCurrency":
                    Debug.WriteLine($"[TopHeadFuncs]: {par}");
                    break;
                case "MenuLogout":
                    Debug.WriteLine($"[TopHeadFuncs]: {par}");
                    break;
                default:
                    Debug.WriteLine($"[TopHeadFuncs]: {par}");
                    MessageBox.Show($"Unexpected parameter {par}");
                    break;
            }
        }
        private async void OnNavChecked(object? parameter)
        {
            var mode = parameter?.ToString() ?? "";
            switch (mode)
            {
                case "NavProducts":
                    SwitchSection("products", "Все товары");
                    await LoadProductsAsync(true);
                    break;

                case "NavStub_Categories":
                    SwitchSection("categories", "Категории товаров");
                    await LoadCategoriesAsync(true);
                    break;

                case "NavStub_Order":
                    SwitchSection("stub", "Заказы");
                    break;

                case "NavStub_Users":
                    SwitchSection("stub", "Пользователи");
                    break;

                case "NavStub_Reviews":
                    SwitchSection("stub", "Отзывы");
                    break;

                case "NavStub_Sellers":
                    SwitchSection("stub", "Продавцы");
                    break;
            }
        }

        private void SwitchSection(string section, string title)
        {
            _activeSection = section;
            SearchText = "";
            Title = title;
            StubTitle = title;

            ProductsVisibility = section == "products" ? Visibility.Visible : Visibility.Collapsed;
            FiltersVisibility = section == "products" ? Visibility.Visible : Visibility.Collapsed;
            CategoriesVisibility = section == "categories" ? Visibility.Visible : Visibility.Collapsed;
            CategoryAddVisibility = section == "categories" ? Visibility.Visible : Visibility.Collapsed;
            StubVisibility = section == "stub" ? Visibility.Visible : Visibility.Collapsed;

            LoadMoreVisibility = Visibility.Collapsed;
            StatusText = "";
            CloseEditModal();
        }
        #endregion

        #region Categories
        private async Task LoadMoreFunc()
        {
            if (_activeSection == "categories")
                await LoadCategoriesAsync(false);
            else if (_activeSection == "products")
                await LoadProductsAsync(false);
        }
        private async Task SearchAsync()
        {
            if (_activeSection == "categories")
                await LoadCategoriesAsync(true);
            else if (_activeSection == "products")
                await LoadProductsAsync(true);
        }

        private async Task LoadCategoriesAsync(bool reset)
        {
            if (_categoriesLoading)
            {
                if (!reset) return;
            }

            var requestId = ++_categoriesRequestId;
            _categoriesLoading = true;

            if (reset)
            {
                _categoriesOffset = 0;
                _categoriesHasMore = false;
                Categories.Clear();
                CategoriesEmptyVisibility = Visibility.Collapsed;
                LoadMoreVisibility = Visibility.Collapsed;
                StatusText = "Загрузка…";
            }

            try
            {
                var response = await Api.PostAsync("categories", new
                {
                    prompt = SearchText ?? "",
                    limit = PageSize,
                    offset = _categoriesOffset
                });

                if (requestId != _categoriesRequestId || _activeSection != "categories") return;

                if (!IsOk(response))
                {
                    ShowApiError(response, "Не удалось загрузить категории");
                    if (reset) StatusText = "";
                    return;
                }

                var added = 0;
                if (response.TryGetProperty("categories", out var arr) && arr.ValueKind == JsonValueKind.Array)
                {
                    foreach (var element in arr.EnumerateArray())
                    {
                        Categories.Add(ParseCategory(element));
                        added++;
                    }
                }

                _categoriesOffset += added;
                _categoriesHasMore = added >= PageSize;
                StatusText = Categories.Count > 0 ? $"Показано: {Categories.Count}" : "";
                CategoriesEmptyVisibility = Categories.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
                LoadMoreVisibility = _categoriesHasMore ? Visibility.Visible : Visibility.Collapsed;
            }
            catch (Exception ex)
            {
                Debug.WriteLine($"[Admin categories] {ex}");
                if (requestId == _categoriesRequestId)
                    StatusText = "Ошибка загрузки категорий";
            }
            finally
            {
                if (requestId == _categoriesRequestId)
                    _categoriesLoading = false;
            }
        }

        private static CategoryItem ParseCategory(JsonElement element)
        {
            var item = new CategoryItem();
            if (element.TryGetProperty("id", out var id) && id.TryGetInt32(out var idValue))
                item.Id = idValue;
            if (element.TryGetProperty("name", out var name) && name.ValueKind == JsonValueKind.String)
                item.Name = name.GetString() ?? "";
            if (element.TryGetProperty("create", out var create) && create.ValueKind == JsonValueKind.String &&
                DateTime.TryParse(create.GetString(), CultureInfo.InvariantCulture,
                    DateTimeStyles.RoundtripKind, out var created))
                item.Create = created;
            return item;
        }

        private async void OnAddCategory(object? parameter)
        {
            if (_activeSection != "categories") return;

            var name = (CategoryNewName ?? "").Trim();
            if (string.IsNullOrEmpty(name))
            {
                MessageBox.Show("Введите название категории", "Категории",
                    MessageBoxButton.OK, MessageBoxImage.Information);
                return;
            }
            if (name.Length > 255)
            {
                MessageBox.Show("Название категории не должно превышать 255 символов", "Категории",
                    MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            var response = await Api.PostAsync("category_add", new
            {
                token = AppState.CurrentUser?.Token ?? "",
                name
            });

            if (IsOk(response))
            {
                CategoryNewName = "";
                await LoadCategoriesAsync(true);
            }
            else
            {
                ShowApiError(response, "Не удалось добавить категорию");
            }
        }

        private void OnEditCategory(object? parameter)
        {
            if (parameter is not CategoryItem category) return;
            _editingCategory = category;
            EditCategoryName = category.Name;
            EditModalVisibility = Visibility.Visible;
        }

        private void CloseEditModal()
        {
            _editingCategory = null;
            EditCategoryName = "";
            EditModalVisibility = Visibility.Collapsed;
        }

        private async void OnSaveCategory(object? parameter)
        {
            if (_editingCategory == null) return;

            var name = (EditCategoryName ?? "").Trim();
            if (string.IsNullOrEmpty(name))
            {
                MessageBox.Show("Введите название категории", "Категории",
                    MessageBoxButton.OK, MessageBoxImage.Information);
                return;
            }
            if (name.Length > 255)
            {
                MessageBox.Show("Название категории не должно превышать 255 символов", "Категории",
                    MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            var category = _editingCategory;
            var response = await Api.PostAsync("category_update", new
            {
                token = AppState.CurrentUser?.Token ?? "",
                cid = category.Id,
                name
            });

            if (IsOk(response))
            {
                CloseEditModal();
                await LoadCategoriesAsync(true);
            }
            else
            {
                ShowApiError(response, "Не удалось обновить категорию");
            }
        }

        private async void OnDeleteCategory(object? parameter)
        {
            if (parameter is not CategoryItem category) return;

            var confirm = MessageBox.Show(
                $"Удалить категорию «{category.Name}»?",
                "Удаление категории",
                MessageBoxButton.YesNo,
                MessageBoxImage.Question);
            if (confirm != MessageBoxResult.Yes) return;

            var response = await Api.PostAsync("category_delete", new
            {
                token = AppState.CurrentUser?.Token ?? "",
                cid = category.Id
            });

            if (IsOk(response))
            {
                await LoadCategoriesAsync(true);
            }
            else
            {
                ShowApiError(response, "Не удалось удалить категорию");
            }
        }
        #endregion

        #region Products
        private async Task LoadProductsAsync(bool reset)
        {
            if (_productsLoading)
            {
                if (!reset) return;
            }

            var requestId = ++_productsRequestId;
            _productsLoading = true;

            if (reset)
            {
                _productsOffset = 0;
                _productsHasMore = false;
                Products.Clear();
                ProductsEmptyVisibility = Visibility.Collapsed;
                LoadMoreVisibility = Visibility.Collapsed;
                StatusText = "Загрузка…";
            }

            try
            {
                var response = await Api.PostAsync("products", new
                {
                    prompt = SearchText ?? "",
                    status = string.IsNullOrEmpty(_productStatus) ? null : _productStatus,
                    limit = PageSize,
                    offset = _productsOffset
                });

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
                        if (added == 0) Debug.WriteLine(element);
                        added++;
                    }
                }

                _productsOffset += added;
                _productsHasMore = added >= PageSize;
                StatusText = Products.Count > 0 ? $"Показано: {Products.Count}" : "";
                ProductsEmptyVisibility = Products.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
                LoadMoreVisibility = _productsHasMore ? Visibility.Visible : Visibility.Collapsed;
                
            }
            catch (Exception ex)
            {
                Debug.WriteLine($"[Admin products] {ex}");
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
            if (element.TryGetProperty("images", out var images))
                item.Images = ParseImages(images);
            if (element.TryGetProperty("seller_id", out var sellerId) && sellerId.TryGetInt32(out var sid))
                item.Seller = $"Продавец #{sid}";

            decimal price = 0;
            if (element.TryGetProperty("price", out var priceEl))
            {
                if (priceEl.ValueKind == JsonValueKind.Number && priceEl.TryGetDecimal(out var p))
                    price = p;
                else if (priceEl.ValueKind == JsonValueKind.String &&
                         decimal.TryParse(priceEl.GetString(), NumberStyles.Any,
                             CultureInfo.InvariantCulture, out var ps))
                    price = ps;
            }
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
            return item;
        }

        private static List<string> ParseImages(JsonElement images)
        {
            var result = new List<string>();

            if (images.ValueKind == JsonValueKind.Array)
            {
                foreach (var image in images.EnumerateArray())
                {
                    if (image.ValueKind == JsonValueKind.String &&
                        !string.IsNullOrWhiteSpace(image.GetString()))
                    {
                        result.Add(image.GetString()!);
                    }
                }
                return result;
            }

            if (images.ValueKind != JsonValueKind.String)
                return result;

            var raw = images.GetString();
            if (string.IsNullOrWhiteSpace(raw))
                return result;

            raw = raw.Trim();
            if (raw.StartsWith('['))
            {
                try
                {
                    using var doc = JsonDocument.Parse(raw);
                    return ParseImages(doc.RootElement);
                }
                catch (JsonException)
                {
                    // Старые записи могут содержать невалидный JSON — разберём как CSV.
                }
            }

            result.AddRange(raw
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Where(image => !string.IsNullOrWhiteSpace(image)));
            return result;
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
}
