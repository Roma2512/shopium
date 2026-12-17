using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Data;
using System.Diagnostics;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Documents;

namespace Shopium.WPF.Models;
public class ProductModel
{
    [JsonProperty("id")]
    public int Id { get; set; }

    [JsonProperty("seller_id")]
    public int SellerId { get; set; }

    [JsonProperty("title")]
    public string Title { get; set; }

    [JsonProperty("description")]
    public string Description { get; set; }

    [JsonProperty("price")]
    public decimal Price { get; set; }

    [JsonProperty("stock")]
    public int Stock { get; set; }

    [JsonProperty("images")]
    public ObservableCollection<string> Images { get; set; }

    [JsonProperty("status")]
    public string Status { get; set; }

    [JsonProperty("create")]
    public DateTime Create { get; set; }

    public ProductModel(){}

    public static async Task<ObservableCollection<ProductModel>> BuildProducts(JsonElement q)
    {
        try
        {
            if (q.GetProperty("ok").GetBoolean())
            {
                var productsJson = q.GetProperty("products").GetRawText();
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
    public override string ToString()
    {
        return $"---| {Id} | Seller({SellerId}) | Title({Title}) | Price({Price}) | Stock({Stock}) | Status({Status}) | Image(0) | Created({Create}) |---";
    }
}