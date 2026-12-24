using System.Globalization;
using Shopium.Models;

namespace Shopium.Converters;

public class ProductStatusColorConverter : IValueConverter
{
    public object Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
    {
        var key = value switch
        {
            ProductStatus.Active => "Success",
            ProductStatus.Pending => "Warning",
            ProductStatus.Blocked => "Danger",
            _ => "SecondaryText"
        };
        return Application.Current!.Resources.TryGetValue(key, out var color) ? color : Colors.Gray;
    }

    public object ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}