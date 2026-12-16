using Shopium.Models;
using Shopium.Services;
using Shopium.Views.Customer;
using Shopium.Views.Seller;
using Shopium.Views.Shared;

namespace Shopium;

public class AppShell : Shell
{
    private readonly IServiceProvider _services;

    public AppShell(IServiceProvider services, UserRole role)
    {
        _services = services;
        Routing.RegisterRoute(nameof(CategoryPage), typeof(CategoryPage));
        Routing.RegisterRoute(nameof(ProductDetailsPage), typeof(ProductDetailsPage));
        Routing.RegisterRoute(nameof(StorePage), typeof(StorePage));

        var tabs = new TabBar();
        if (role == UserRole.Seller)
        {
            tabs.Items.Add(CreateTab("TabOverview", "overview.png", Resolve<SellerDashboardPage>));
            tabs.Items.Add(CreateTab("TabProducts", "products.png", Placeholder("TabProducts")));
            tabs.Items.Add(CreateTab("TabOrders", "orders.png", Placeholder("TabOrders")));
            tabs.Items.Add(CreateTab("TabStatistics", "statistics.png", Placeholder("TabStatistics")));
        }
        else
        {
            tabs.Items.Add(CreateTab("TabHome", "home.png", Resolve<HomePage>, "home"));
            tabs.Items.Add(CreateTab("TabCatalog", "catalog.png", Resolve<CatalogPage>, "catalog"));
            tabs.Items.Add(CreateTab("TabCart", "cart.png", Placeholder("TabCart"), "cart"));
            tabs.Items.Add(CreateTab("TabFavorites", "favorites.png", Placeholder("TabFavorites")));
        }
        tabs.Items.Add(CreateTab("TabProfile", "profile.png", Resolve<ProfilePage>));

        Items.Add(tabs);
    }

    private Page Resolve<TPage>() where TPage : Page => _services.GetRequiredService<TPage>();

    private static Func<Page> Placeholder(string titleKey) => () => new PlaceholderPage(titleKey);

    private static ShellContent CreateTab(string titleKey, string icon, Func<Page> createPage, string? route = null)
    {
        var content = new ShellContent
        {
            Icon = icon,
            ContentTemplate = new DataTemplate(createPage)
        };
        if (route is not null)
            content.Route = route;

        content.SetBinding(BaseShellItem.TitleProperty,
            new Binding($"[{titleKey}]", source: LocalizationService.Instance));
        return content;
    }
}