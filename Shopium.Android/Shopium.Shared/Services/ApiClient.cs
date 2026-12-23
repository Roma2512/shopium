using Shopium.Services;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Globalization;

namespace Shopium;

public class ApiClient
{
    const string Url = "https://shopium.vanilaworld.ru/api";

    readonly HttpClient http;

    public ApiClient() : this(new HttpClient { Timeout = TimeSpan.FromSeconds(15) })
    {
    }

    public ApiClient(HttpClient http) => this.http = http;

    public string? Token { get; set; }

    public async Task<JsonElement> PostAsync(string mode, object? fields = null)
    {
        var body = new Dictionary<string, object?> { ["mode"] = mode };
        if (Token is not null)
            body["token"] = Token;
        if (fields is not null)
            foreach (var property in fields.GetType().GetProperties())
                body[property.Name] = property.GetValue(fields);

        try
        {
            using var response = await http.PostAsJsonAsync(Url, body);
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<JsonElement>();
        }
        catch (HttpRequestException ex) when (ex.StatusCode is not null)
        {
            throw new ServiceException(ServiceError.Server);
        }
        catch (Exception ex) when (ex is HttpRequestException or WebException or IOException
                              or TaskCanceledException or JsonException)
        {
            throw new ServiceException(ServiceError.Network);
        }
    }
}

public static class ApiResponse
{
    public static bool IsOk(this JsonElement response) =>
        response.TryGetProperty("ok", out var ok) && ok.ValueKind == JsonValueKind.True;

    public static int ErrorCode(this JsonElement response) =>
        response.TryGetProperty("err", out var err) && err.TryGetInt32(out var code) ? code : 0;
    public static decimal GetMoney(this JsonElement json, string name) =>
json.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Number
&& value.TryGetDecimal(out var money)
? money
: 0;
    public static int GetCount(this JsonElement json, string name) =>
json.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Number
&& value.TryGetInt32(out var count)
? count
: 0;
    public static string GetText(this JsonElement json, string name) =>
json.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String
? value.GetString() ?? ""
: "";
    public static DateTime GetDate(this JsonElement json, string name) =>
    DateTime.TryParse(json.GetText(name), CultureInfo.InvariantCulture,
        DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var date)
        ? date.ToLocalTime()
        : default;
}