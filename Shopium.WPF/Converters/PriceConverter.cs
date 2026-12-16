using Shopium.WPF.Services;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Data;

namespace Shopium.WPF.Converters;
public sealed class PriceConverter : IMultiValueConverter
{
    public object Convert(object[] values, Type targetType, object parameter, CultureInfo culture)
    {
        if (values == null || values.Length < 1 ||
            values[0] == null || values[0] == DependencyProperty.UnsetValue) return string.Empty;
        try
        {
            var price = System.Convert.ToDecimal(values[0], CultureInfo.InvariantCulture);
            return CurrencyManager.Instance.Format(price);
        }
        catch { return string.Empty; }
    }
    public object[] ConvertBack(object value, Type[] targetTypes, object parameter, CultureInfo culture)
        => throw new NotSupportedException();
}
