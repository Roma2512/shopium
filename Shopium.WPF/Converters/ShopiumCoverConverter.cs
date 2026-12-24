using System;
using System.Diagnostics;
using System.Globalization;
using System.Windows.Data;
using System.Windows.Media.Imaging;

namespace Shopium.WPF.Converters;
public class ShopiumCoverConverter : IValueConverter
{
    private const string BaseUrl = "https://shopium.vanilaworld.ru/cover/";

    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        var images = value as IEnumerable<string>;
        var fileName = images?.FirstOrDefault();
        Debug.WriteLine($"[GetImage-Filename]: {fileName}");
        if (string.IsNullOrWhiteSpace(fileName))
            return null;

        var url = $"{BaseUrl}{fileName}";
        Debug.WriteLine($"[GetImage-Url]: {url}");
        var bitmap = new BitmapImage();
        bitmap.BeginInit();
        bitmap.UriSource = new Uri(url, UriKind.Absolute);
        bitmap.CacheOption = BitmapCacheOption.OnLoad;
        bitmap.EndInit();
        bitmap.Freeze();

        return bitmap;

    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)=>throw new NotSupportedException();
}