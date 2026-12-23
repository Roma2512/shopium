using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Linq;
using System.Runtime.Serialization;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Controls;
using System.Windows.Media.Imaging;

namespace Shopium.WPF.Models;
public class ProductItem
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    [DataMember(Name = "images")]
    public List<string>? Images { get; set; }
    public string Seller { get; set; } = "";
    public string PriceText { get; set; } = "";
    public string Status { get; set; } = "";
    public string StatusLabel { get; set; } = "";
    public string Initial => string.IsNullOrWhiteSpace(Title)
        ? "?"
        : Title.Trim()[0].ToString().ToUpperInvariant();
    public string IdText => $"#{Id}";
    public List<object> Actions { get; } = new();
}