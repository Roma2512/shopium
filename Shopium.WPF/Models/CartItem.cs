using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using Newtonsoft.Json;
using Shopium.WPF.Services;

namespace Shopium.WPF.Models;
public class CartItem:INotifyPropertyChanged
{
    #region Privates
    private int _qty;
    #endregion

    #region Properties
    [JsonProperty("product")]
    public ProductModel Product { get; set; }

    [JsonProperty("quantity")]
    public int Qty
    {
        get => _qty;
        set { _qty = value; Raise(nameof(Qty)); Raise(nameof(LineTotal)); }
    }
    #endregion

    #region Constructor
    //public CartItem(ProductModel product, int qty) { Product = product; Qty = qty; }
    public CartItem(ProductModel product) { Product = product; Qty = 1; }
    [JsonConstructor]
    public CartItem(
    [JsonProperty("product")] ProductModel product,
    [JsonProperty("quantity")] int qty)
    {
        Product = product;
        Qty = qty;
    }
    #endregion

    #region Methods
    public string LineTotal => CurrencyManager.Instance.Format(Convert.ToDecimal(Product.Price, CultureInfo.InvariantCulture) * Qty);
    public event PropertyChangedEventHandler ?PropertyChanged;
    internal void RaiseLineTotal() => Raise(nameof(LineTotal));
    private void Raise(string n) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(n));
    public void AddQty() { Qty++; }

    public static async Task<ObservableCollection<CartItem>> BuildCart(JsonElement q)
    {
        try
        {
            if (q.GetProperty("ok").GetBoolean())
            {
                // Получаем строковое представление JSON-массива из свойства "result" 
                // (если у вас свойство называется иначе, например "data" или "cart", замените здесь)
                Debug.WriteLine($"\n----------\n{q}\n----------\n");
                var productsJson = q.GetProperty("cart").GetRawText();
                Debug.WriteLine($"\n----------\n{productsJson}\n----------\n");
                // Десериализуем. Добавлен оператор ?? new() на случай, если JsonConvert вернет null
                return JsonConvert.DeserializeObject<ObservableCollection<CartItem>>(productsJson) ?? new();
            }
            else
            {
                MessageBox.Show($"Token is invalid:{q}", "Auth Error");
                return new();
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine(ex);
            return new();
        }
    }
    #endregion
}