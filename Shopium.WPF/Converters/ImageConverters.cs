using System;
using System.Globalization;
using System.IO;
using System.Windows.Data;
using System.Windows.Media.Imaging;

namespace Shopium.WPF.Converters
{
    public class FilePathToImageConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            if (value is not string source || string.IsNullOrWhiteSpace(source))
                return null;

            try
            {
                if (source.StartsWith("data:image", StringComparison.OrdinalIgnoreCase))
                    return FromDataUrl(source);

                if (Uri.TryCreate(source, UriKind.Absolute, out var uri))
                {
                    if (uri.Scheme == Uri.UriSchemeHttp ||
                        uri.Scheme == Uri.UriSchemeHttps ||
                        uri.Scheme == Uri.UriSchemeFile)
                    {
                        return new BitmapImage(uri);
                    }
                }

                if (File.Exists(source))
                {
                    var bitmap = new BitmapImage();

                    using var stream = new FileStream(
                        source,
                        FileMode.Open,
                        FileAccess.Read,
                        FileShare.Read);

                    bitmap.BeginInit();
                    bitmap.CacheOption = BitmapCacheOption.OnLoad;
                    bitmap.StreamSource = stream;
                    bitmap.EndInit();
                    bitmap.Freeze();

                    return bitmap;
                }
            }
            catch
            {
                return null;
            }

            return null;
        }

        public object ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            throw new NotSupportedException();
        }

        private static object? FromDataUrl(string dataUrl)
        {
            var commaIndex = dataUrl.IndexOf(',');

            if (commaIndex < 0 || commaIndex + 1 >= dataUrl.Length)
                return null;

            var base64 = dataUrl[(commaIndex + 1)..];
            var bytes = System.Convert.FromBase64String(base64);

            using var stream = new MemoryStream(bytes);

            var bitmap = new BitmapImage();
            bitmap.BeginInit();
            bitmap.CacheOption = BitmapCacheOption.OnLoad;
            bitmap.StreamSource = stream;
            bitmap.EndInit();
            bitmap.Freeze();

            return bitmap;
        }
    }

    public class AvatarConverter : FilePathToImageConverter
    {
    }
}