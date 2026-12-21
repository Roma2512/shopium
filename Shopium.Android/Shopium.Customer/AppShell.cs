using Shopium.Models;
using Shopium.Services;
using Shopium.Views.Customer;
using Shopium.Views.Shared;

namespace Shopium;

public class AppShell : Shell
{
    private readonly IServiceProvider _services;

    public AppShell(IServiceProvider services)
    {
        _services = services;
        Routing.RegisterRoute(nameof(CategoryPage), typeof(CategoryPage));
        Routing.RegisterRoute(nameof(ProductDetailsPage), typeof(ProductDetailsPage));
        Routing.RegisterRoute(nameof(CheckoutPage), typeof(CheckoutPage));
        Routing.RegisterRoute(nameof(OrderHistoryPage), typeof(OrderHistoryPage));

        var tabs = new TabBar();
        tabs.Items.Add(CreateTab("TabHome", "home.png", Resolve<HomePage>, "home"));
        tabs.Items.Add(CreateTab("TabCatalog", "catalog.png", Resolve<CatalogPage>, "catalog"));
        tabs.Items.Add(CreateTab("TabCart", "cart.png", Resolve<CartPage>, "cart"));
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