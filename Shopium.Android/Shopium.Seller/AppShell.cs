using Shopium.Services;
using Shopium.Views.Seller;

namespace Shopium;

public class AppShell : Shell
{
    public AppShell(IServiceProvider services)
    {
        Routing.RegisterRoute(nameof(ProductFormPage), typeof(ProductFormPage));

        var tabs = new TabBar();
        tabs.Items.Add(CreateTab("TabStatistics", "statistics.png", services.GetRequiredService<DashboardPage>));
        tabs.Items.Add(CreateTab("TabOrders", "orders.png", services.GetRequiredService<SellerOrdersPage>));
        tabs.Items.Add(CreateTab("TabProducts", "products.png", services.GetRequiredService<SellerProductsPage>));
        tabs.Items.Add(CreateTab("TabProfile", "profile.png", services.GetRequiredService<ProfilePage>));

        Items.Add(tabs);
    }

    private static ShellContent CreateTab(string titleKey, string icon, Func<Page> createPage)
    {
        var content = new ShellContent
        {
            Icon = icon,
            ContentTemplate = new DataTemplate(createPage)
        };
        content.SetBinding(BaseShellItem.TitleProperty,
            new Binding($"[{titleKey}]", source: LocalizationService.Instance));
        return content;
    }
}
