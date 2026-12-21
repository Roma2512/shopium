using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Shopium.WPF.Models
{
    public class CategoryItem
    {
        public int Id { get; set; }
        public string Name { get; set; } = "";
        public DateTime? Create { get; set; }

        public string IdText => $"#{Id}";
        public string CreateText => Create.HasValue
            ? Create.Value.ToLocalTime().ToString("dd.MM.yyyy HH:mm", CultureInfo.CurrentCulture)
            : "—";
    }
}
