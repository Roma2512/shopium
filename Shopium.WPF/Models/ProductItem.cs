using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Models;
public class ProductItem
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    private Dictionary<int, string> _images;
    public Dictionary<int, string> Images
    {
        get => _images;
        set {
            _images = value;
            PreviewImage = value[0];
        }
    }
    public string PreviewImage { get; set; } = "";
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