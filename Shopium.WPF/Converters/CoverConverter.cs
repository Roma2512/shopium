using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Png;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Windows.Data;
using System.Windows.Media.Imaging;
//using static System.Net.WebRequestMethods;

namespace Shopium.WPF.Converters;
public sealed class CoverConverter : IValueConverter
{
    private const string BaseUrl = "https://shopium.vanilaworld.ru/cover/";
    private static readonly HttpClient Http = new();
    public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
    {
        return null;
        if (value is not IEnumerable<string> images)
            return null;

        var fileName = images.FirstOrDefault();
        Log($"[CoverConverter] FileName: {fileName ?? "<null>"}");
        if (string.IsNullOrWhiteSpace(fileName))
            return null;

        var url = $"{BaseUrl}{fileName}";
        Log($"[CoverConverter] URL: {url}");

        try
        {
            using var resp = Http.Send(new HttpRequestMessage(HttpMethod.Get, url));
            resp.EnsureSuccessStatusCode();
            var bytes = resp.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult();

            using var input = new MemoryStream(bytes);
            using var img = Image.Load(input);

            using var png = new MemoryStream();

            img.SaveAsPng(png);
            png.Position = 0;

            var bitmap = new BitmapImage();
            bitmap.BeginInit();
            bitmap.CacheOption = BitmapCacheOption.OnLoad;
            bitmap.StreamSource = png;
            bitmap.EndInit();
            bitmap.Freeze();
            return bitmap;
        }
        catch (Exception ex)
        {
            Log($"[CoverConverter] Не удалось загрузить обложку '{url}': {ex.Message}");
            return null;
        }
    }

    public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) =>
        throw new NotSupportedException();

    [Conditional("DEBUG")]
    private static void Log(string message)
    {
        Debug.WriteLine(message);
        Console.WriteLine(message);
    }
}
