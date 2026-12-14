using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;

namespace Shopium.WPF;
public static class Api
{
    private static readonly HttpClient _client = new()
    {
        BaseAddress = new Uri("http://localhost:5000/api")
    };

    private const string ApiKey = "твой_api_ключ";

    public static async Task<JsonElement> PostAsync(string mode, object extra = null)
    {
        var data = new Dictionary<string, object>
        {
            ["api"] = ApiKey,
            ["mode"] = mode
        };

        if (extra != null)
        {
            foreach (var prop in extra.GetType().GetProperties())
                data[prop.Name] = prop.GetValue(extra);
        }

        var resp = await _client.PostAsJsonAsync("", data);
        var json = await resp.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<JsonElement>(json);
    }
}