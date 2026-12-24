using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Models;
public class SellerInfo
{
    public int Id { get; set; }
    public string StoreName { get; set; } = "";
    public string? Avatar { get; set; }
    public string Status { get; set; } = "none";
}