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
        var fileName = value?.ToString();
        Debug.WriteLine($"[GetImage-Filename]: {fileName}");
        if (string.IsNullOrWhiteSpace(fileName))
            return null;

        var url = $"{BaseUrl}{fileName}";
        Debug.WriteLine($"[GetImage-Url]: {url}");
        var image = new BitmapImage();
        image.BeginInit();
        image.UriSource = new Uri(url, UriKind.Absolute);
        image.CacheOption = BitmapCacheOption.OnLoad;
        image.EndInit();
        image.Freeze();

        return image;
    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)=>throw new NotSupportedException();
}