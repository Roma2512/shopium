using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Models;

public class ActionItem
{
    public object? Row { get; set; }
    public string Action { get; set; } = "";
    public string Label { get; set; } = "";
    public System.Windows.Media.Brush BackgroundBrush { get; set; } =
        System.Windows.Media.Brushes.Transparent;
    public System.Windows.Media.Brush ForegroundBrush { get; set; } =
        System.Windows.Media.Brushes.Black;
}