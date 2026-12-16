using System;
using System.Collections.Generic;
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
using Newtonsoft.Json;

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

    [JsonProperty("image")]
    public string Image { get; set; }

    [JsonProperty("status")]
    public string Status { get; set; }

    [JsonProperty("create")]
    public DateTime Create { get; set; }

    public ProductModel(){}

    public static async Task<List<ProductModel>> BuildProducts(JsonElement q)
    {
        try
        {
            if (q.GetProperty("ok").GetBoolean())
            {
                var productsJson = q.GetProperty("products").GetRawText();
                string result = productsJson.Length > 1200 ? productsJson[..1200] : productsJson;
                Debug.WriteLine(result);

                return JsonConvert.DeserializeObject<List<ProductModel>>(productsJson);
            }
            else
            {
                MessageBox.Show("Token is invalid", "Auth Error");
                return new List<ProductModel>();
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine(ex);
            return new List<ProductModel>();
        }

    }
    public override string ToString()
    {
        return $"---| {Id} | Seller({SellerId}) | Title({Title}) | Price({Price}) | Stock({Stock}) | Status({Status}) | Image({Image}) | Created({Create}) |---";
    }
}