using Shopium.WPF.Localization;
using Shopium.WPF.Models;
using Shopium.WPF.Services;
using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Collections.Specialized;
using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;

namespace Shopium.WPF.Views;

public partial class MainPage
{
    private ObservableCollection<CartItem> _cartItems = new();
    private readonly HashSet<object> _pendingAdds = new();
    private ProductModel _lastAdded;
    private DispatcherTimer _toastTimer;
    private bool _cartWired;

    private void MainPage_LoadedCart(object sender, RoutedEventArgs e)
    {
        if (_cartWired) return;
        _cartWired = true;
        LoadCartAsync();
        CartItems.ItemsSource = _cartItems;
        _cartItems.CollectionChanged += CartItems_Changed;
        CurrencyManager.Instance.PropertyChanged += (s, ev) =>
        {
            if (ev.PropertyName == nameof(CurrencyManager.CurrentCode))
            {
                foreach (var line in _cartItems) line.RaiseLineTotal();
                UpdateCartTotal();
            }
        };
        UpdateCartBadge(false);
        UpdateCartTotal();
    }

    private void CartItems_Changed(object sender, NotifyCollectionChangedEventArgs e)
    {
        if (e.OldItems != null)
            foreach (CartItem l in e.OldItems) l.PropertyChanged -= Line_Changed;
        if (e.NewItems != null)
            foreach (CartItem l in e.NewItems) l.PropertyChanged += Line_Changed;
        UpdateCartBadge(true);
        UpdateCartTotal();
    }

    private void Line_Changed(object sender, PropertyChangedEventArgs e)
    {
        if (e.PropertyName == nameof(CartItem.Qty))
        {
            UpdateCartBadge(false);
            UpdateCartTotal();
        }
    }

    private CartItem FindLine(ProductModel p) => _cartItems.FirstOrDefault(l => ReferenceEquals(l.Product, p));

    private void AddToCart_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button b && b.DataContext is ProductModel p)
            _ = AddProductAsync(p);
    }

    private async void LoadCartAsync()
    {
        Debug.WriteLine($"[DEBUG] Load Cart, Tok({currentUser.Token})");
        var list = await CartItem.BuildCart(await Api.PostAsync("cart", new { token = currentUser.Token }));
        Debug.WriteLine($"[DEBUG] Load Products - ({list.Count})");
        _cartItems.Clear();

        // Из api я получаю список товаров в корзине, в виде ObservableCollection<ProductModel>
        // Мне нужно заполнить список _cartItems, где храниться (ProductModel, qty)
        // Нужно определить если уже item в корзине
        // если есть то сделать .AddQty()
        // если нет, то добавить через _cartItems.Add(new CartItem(item, 1));

        foreach (var item in list)
        {
            _cartItems.Add(item);
        }
    }
    private async Task AddProductAsync(ProductModel p)
    {
        //if (p.Stock <= 0) return;
        //var line = FindLine(p);
        //if (line != null && line.Qty >= p.Stock)
        //{
        //    ShowToast(LocalizationManager.Instance["Cart.Limit"]);
        //    return;
        //}
        //if (!_pendingAdds.Add(p.Id)) return;

        //Mouse.OverrideCursor = Cursors.Wait;
        //try
        //{
        //    var res = await Task.Run(() => Api.Post("add_cart", new { token = currentUser.Token, pid = p.Id }));
        //    Debug.WriteLine($"Resp - {res}");

        //    if (line == null) _cartItems.Add(new CartItem(p));
        //    else line.Qty += 1;

        //    UpdateCartBadge(true);
        //    UpdateCartTotal();
        //    ShowToast(string.Format(LocalizationManager.Instance["Cart.Added"], p.Title));
        //}
        //catch
        //{
        //    ShowToast(LocalizationManager.Instance["Cart.Error"]);
        //}
        //finally
        //{
        //    _pendingAdds.Remove(p.Id);
        //    Mouse.OverrideCursor = null;
        //}
        Debug.WriteLine($"Enter add_item");
        var res = await Task.Run(() => Api.Post("add_cart", new { token = currentUser.Token, pid = p.Id }));
        Debug.WriteLine($"Response - {res}");
        //LoadCartAsync();
        if (res.GetProperty("ok").GetBoolean())
        {
            AddItemLocal(p);
        }
        else
        {
            Debug.WriteLine($"[Add to Cart]: {res.GetProperty("message").GetRawText()}");
        }
    }
    private void AddItemLocal(ProductModel p)
    {
        var a = FindLine(p);
        if (a != null)
        {
            Debug.WriteLine("[Add to Cart]: Item exists");
            a.AddQty();
        }
        else
        {
            Debug.WriteLine("[Add to Cart]: New item added");
            _cartItems.Add(new CartItem(p));
        }
    }

    private void IncreaseQty_Click(object sender, RoutedEventArgs e)
    {
        if (!(sender is Button b) || !(b.DataContext is CartItem line)) return;
        if (line.Qty >= line.Product.Stock) { ShowToast(LocalizationManager.Instance["Cart.Limit"]); return; }
        line.Qty += 1;
    }

    private void DecreaseQty_Click(object sender, RoutedEventArgs e)
    {
        if (!(sender is Button b) || !(b.DataContext is CartItem line)) return;
        if (line.Qty <= 1) _cartItems.Remove(line);
        else line.Qty -= 1;
    }

    private void RemoveLine_Click(object sender, RoutedEventArgs e)
    {
        //if (!(sender is Button b) || !(b.DataContext is CartItem line)) return;
        //_cartItems.Remove(line);

    }

    private void CartButton_Click(object sender, RoutedEventArgs e)
    {
        UpdateCartTotal();
        CartPopup.IsOpen = !CartPopup.IsOpen;
    }

    private void UpdateCartBadge(bool pop)
    {
        int count = _cartItems.Sum(l => l.Qty);
        CartBadgeText.Text = count > 99 ? "99+" : count.ToString(CultureInfo.InvariantCulture);
        CartBadge.Visibility = count > 0 ? Visibility.Visible : Visibility.Collapsed;
        if (pop && count > 0)
        {
            var anim = new DoubleAnimationUsingKeyFrames();
            anim.KeyFrames.Add(new EasingDoubleKeyFrame(1, KeyTime.FromTimeSpan(TimeSpan.Zero)));
            anim.KeyFrames.Add(new EasingDoubleKeyFrame(1.35, KeyTime.FromTimeSpan(TimeSpan.FromSeconds(0.12))));
            anim.KeyFrames.Add(new EasingDoubleKeyFrame(1, KeyTime.FromTimeSpan(TimeSpan.FromSeconds(0.28))));
            CartBadgeScale.BeginAnimation(ScaleTransform.ScaleXProperty, anim);
            CartBadgeScale.BeginAnimation(ScaleTransform.ScaleYProperty, anim.Clone());
        }
    }

    private void UpdateCartTotal()
    {
        decimal total = _cartItems.Sum(l => Convert.ToDecimal(l.Product.Price, CultureInfo.InvariantCulture) * l.Qty);
        CartTotal.Text = CurrencyManager.Instance.Format(total);
        CartEmptyText.Visibility = _cartItems.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
    }

    private void ShowToast(string message)
    {
        ToastText.Text = message;
        ToastHost.Visibility = Visibility.Visible;
        ToastHost.BeginAnimation(OpacityProperty, new DoubleAnimation(1, TimeSpan.FromSeconds(0.18)));

        _toastTimer?.Stop();
        _toastTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2.8) };
        _toastTimer.Tick += (s, e) => { _toastTimer.Stop(); HideToast(); };
        _toastTimer.Start();
    }


    private void HideToast()
    {
        var fade = new DoubleAnimation(0, TimeSpan.FromSeconds(0.25));
        fade.Completed += (s, e) => ToastHost.Visibility = Visibility.Collapsed;
        ToastHost.BeginAnimation(OpacityProperty, fade);
    }
}
