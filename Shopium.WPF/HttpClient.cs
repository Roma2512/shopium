using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Windows;

namespace Shopium.WPF;
public static class Api
{
    private static readonly HttpClient _client = new()
    {
        BaseAddress = new Uri("https://shopium.vanilaworld.ru/api")
    };
    public static async Task<JsonElement> PostAsync(string mode, object extra = null)
    {
        var data = new Dictionary<string, object>
        {
            ["mode"] = mode
        };

        if (extra != null)
        {
            foreach (var prop in extra.GetType().GetProperties())
                data[prop.Name] = prop.GetValue(extra);
        }
        
        try
        {
            var resp = await _client.PostAsJsonAsync("", data);
            var json = await resp.Content.ReadAsStringAsync();
            return JsonSerializer.Deserialize<JsonElement>(json);
        }
        catch (Exception ex)
        { 
            MessageBox.Show(ex.Message, "Error Fetch");
            return JsonSerializer.Deserialize<JsonElement>(0);
        }
    }
    public static JsonElement Post(string mode, object extra = null)
    {
        var data = new Dictionary<string, object>
        {
            ["mode"] = mode
        };

        if (extra != null)
        {
            foreach (var prop in extra.GetType().GetProperties())
                data[prop.Name] = prop.GetValue(extra);
        }

        try
        {
            var resp = _client.PostAsJsonAsync("", data);
            //var json = resp.Content.ReadAsStringAsync();
            var json = resp.Result.Content.ReadAsStream();
            return JsonSerializer.Deserialize<JsonElement>(json);
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, "Error Fetch");
            return JsonSerializer.Deserialize<JsonElement>(0);
        }
    }
}