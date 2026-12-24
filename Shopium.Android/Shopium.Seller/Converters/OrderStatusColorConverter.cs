using System.Globalization;
using Shopium.Models;

namespace Shopium.Converters;

public class OrderStatusColorConverter : IValueConverter
{
    public object Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
    {
        var key = value switch
        {
            OrderStatus.Sent => "Warning",
            OrderStatus.Delivered => "Success",
            OrderStatus.Cancelled => "Danger",
            _ => "Info"
        };
        return Application.Current!.Resources.TryGetValue(key, out var color) ? color : Colors.Gray;
    }

    public object ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}