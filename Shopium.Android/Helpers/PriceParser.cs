using System.Globalization;

namespace Shopium.Helpers;

public static class PriceParser
{
    // ну тут типо пустая строчка типо без ограничений
    public static bool TryParse(string text, out decimal? price)
    {
        price = null;
        if (string.IsNullOrWhiteSpace(text))
            return true;

        if (!decimal.TryParse(text.Trim().Replace(',', '.'), NumberStyles.AllowDecimalPoint,
                CultureInfo.InvariantCulture, out var value))
            return false;

        price = value;
        return true;
    }
}
