using Shopium.WPF.ViewModels;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Models;
public class OrderItem : VM
{
    public int Id { get; set; }
    public string Status { get; set; } = "";
    public string StatusLabel { get; set; } = "";
    public string Address { get; set; } = "";
    public string BuyerName { get; set; } = "";
    public string BuyerAvatar { get; set; } = "";
    public string BuyerInitial => (BuyerName.Length > 0 ? BuyerName[..1] : "?").ToUpperInvariant();
    public string ItemsText { get; set; } = "";
    public string TotalText { get; set; } = "";
    public DateTime Create { get; set; }
    public string CreateText => Create.ToString("dd.MM.yyyy HH:mm");
    public string IdText => $"#{Id}";

    private List<ActionItem> _actions = [];
    public List<ActionItem> Actions
    {
        get => _actions;
        set { _actions = value; Notify(nameof(Actions)); }
    }
}