using System.Globalization;
using Shopium.Services;

namespace Shopium.Converters;

public class ProductStatusTextConverter : IValueConverter
{
    public object Convert(object? value, Type targetType, object? parameter, CultureInfo culture) =>
        LocalizationService.Instance[$"ProductStatus{value}"];

    public object ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}