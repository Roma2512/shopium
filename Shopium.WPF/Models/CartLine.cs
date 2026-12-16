using Newtonsoft.Json;
using Shopium.WPF.Services;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using System.Windows;

namespace Shopium.WPF.Models;

public sealed class CartLine : INotifyPropertyChanged
{
    private int _qty;
    public CartLine(ProductModel product, int qty) { Product = product; _qty = qty; }
    public ProductModel Product { get; }
    public int Qty
    {
        get => _qty;
        set { _qty = value; Raise(nameof(Qty)); Raise(nameof(LineTotal)); }
    }
    public void AddQty() { Qty++; }
    public string LineTotal => CurrencyManager.Instance.Format(Convert.ToDecimal(Product.Price, CultureInfo.InvariantCulture) * Qty);
    public event PropertyChangedEventHandler PropertyChanged;
    internal void RaiseLineTotal() => Raise(nameof(LineTotal));
    private void Raise(string n) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(n));

    public static async Task<ObservableCollection<ProductModel>> BuildCart(JsonElement q)
    {
        try
        {
            if (q.GetProperty("ok").GetBoolean())
            {
                var productsJson = q.GetProperty("cart").GetRawText();
                string result = productsJson.Length > 1200 ? productsJson[..1200] : productsJson;
                Debug.WriteLine(result);

                return JsonConvert.DeserializeObject<ObservableCollection<ProductModel>>(productsJson);
            }
            else
            {
                MessageBox.Show("Token is invalid", "Auth Error");
                return new ObservableCollection<ProductModel>();
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine(ex);
            return new ObservableCollection<ProductModel>();
        }

    }
}