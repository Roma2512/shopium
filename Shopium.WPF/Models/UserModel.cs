using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;

namespace Shopium.WPF.Models
{
    public class UserModel
    {
        public int Id { get; set; } = 0;
        public string Username { get; set; } = "";
        public string Token { get; set; } = "";
        public string Role { get; set; } = "";
        public string Email { get; set; } = "";
        public DateTime Create { get; set; }= DateTime.Now;
        public UserModel(){}
        public UserModel(string username, string token, string role, DateTime create)
        {
            Username = username;
            Token = token;
            Role = role;
            Create = create;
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
                    Token = "";
                    Role = a.GetProperty("role").GetString();
                    Email = a.GetProperty("email").GetString();
                    Create = DateTime.Parse(a.GetProperty("create").GetString(), CultureInfo.InvariantCulture);
                }
                else
                {
                    MessageBox.Show("Token is invalid","Auth Error");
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
}
