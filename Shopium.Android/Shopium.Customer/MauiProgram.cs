using CommunityToolkit.Maui;
using Shopium.Services;
using Shopium.ViewModels;
using Shopium.Views.Auth;
using Shopium.Views.Customer;
using Shopium.Views.Shared;
using Microsoft.Extensions.Logging;

namespace Shopium;

public static class MauiProgram
{
#if DEBUG
    private static readonly bool UseMocks = true;
#else
    private static readonly bool UseMocks = false;
#endif

    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder
            .UseMauiApp<App>()
            .UseMauiCommunityToolkit();

#if DEBUG
        builder.Logging.AddDebug();
#endif

        builder.Services
            .AddDataServices()
            .AddAppServices()
            .AddScreens()
            .AddSingleton<ApiClient>();

        return builder.Build();
    }

    private static IServiceCollection AddDataServices(this IServiceCollection services)
    {
        if (!UseMocks)
            throw new InvalidOperationException("Сервисы для Flask появятся на этапе С2–С3, пока запускайте Debug.");

        return services

            .AddSingleton<ICartService, ApiCartService>()
            .AddSingleton<ICategoryService, ApiCategoryService>()
            .AddSingleton<IProductService, ApiProductService>()
            .AddSingleton<ApiClient>()
            .AddSingleton<IAuthService, ApiAuthService>();
    }

    private static IServiceCollection AddAppServices(this IServiceCollection services) => services
        .AddSingleton(SecureStorage.Default)
        .AddSingleton<SessionService>()
        .AddSingleton<INavigator, Navigator>();

    private static IServiceCollection AddScreens(this IServiceCollection services) => services
        .AddTransient<OrderHistoryPage>().AddTransient<OrderHistoryViewModel>()
        .AddSingleton<ICartService, ApiCartService>()
        .AddSingleton<IOrderService, ApiOrderService>()
        .AddTransient<CheckoutPage>().AddTransient<CheckoutViewModel>()
        .AddTransient<CartPage>().AddTransient<CartViewModel>()
        .AddTransient<WelcomePage>().AddTransient<WelcomeViewModel>()
        .AddTransient<LoginPage>().AddTransient<LoginViewModel>()
        .AddTransient<CustomerRegisterPage>().AddTransient<CustomerRegisterViewModel>()
        .AddTransient<HomePage>().AddTransient<HomeViewModel>()
        .AddTransient<CatalogPage>().AddTransient<CatalogViewModel>()
        .AddTransient<CategoryPage>().AddTransient<CategoryViewModel>()
        .AddTransient<ProductDetailsPage>().AddTransient<ProductDetailsViewModel>()
        .AddTransient<ProfilePage>().AddTransient<ProfileViewModel>()
        .AddTransient<StatesDemoPage>();
}
