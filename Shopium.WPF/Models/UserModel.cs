using System;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using System.Windows;

namespace Shopium.WPF.Models;
public class UserModel
{
    public int Id { get; set; } = 0;
    public string Username { get; set; } = "";
    public string Token { get; set; } = "";
    public string Role { get; set; } = "";
    public string Email { get; set; } = "";
    public DateTime Create { get; set; } = DateTime.Now;
    public SellerInfo? Seller { get; set; }
    public UserModel(){}
    public UserModel(string username, string role)
    {
        Username = username;
        Role = role;
    }

    public async void BuildUser(JsonElement q)
    {
        try
        {
            if (q.GetProperty("ok").GetBoolean() == true)
            {
                var a = q.GetProperty("user");
                Debug.WriteLine(q);
                Id = a.GetProperty("id").GetInt32();
                Username = a.GetProperty("username").GetString();
                Role = a.GetProperty("role").GetString();
                Email = a.GetProperty("email").GetString();
                Create = DateTime.Parse(a.GetProperty("create").GetString(), CultureInfo.InvariantCulture);

                if (q.TryGetProperty("seller", out var sellerEl) &&
                    sellerEl.ValueKind == JsonValueKind.Object)
                {
                    Seller = new SellerInfo
                    {
                        Id = sellerEl.GetProperty("id").GetInt32(),
                        StoreName = sellerEl.TryGetProperty("store_name", out var name)
                            ? name.GetString() ?? "Мой магазин"
                            : "Мой магазин",
                        Avatar = sellerEl.TryGetProperty("avatar", out var avatar)
                            ? avatar.GetString()
                            : null,
                        Status = sellerEl.TryGetProperty("status", out var status)
                            ? status.GetString() ?? "none"
                            : "none"
                    };
                }
            }
            else
            {
                MessageBox.Show($"Token is invalid\n{q.GetProperty("message").GetRawText()}","Auth Error");
                return;
            }
        }
        catch (Exception ex)
        {
            Debug.WriteLine(ex);
            return ;
        }
    }

    public override string ToString()
    {
        return $"---| {Id} | User({Username}) | Email({Email}) | Role({Role}) | Create({Create}) |---";
    }
}