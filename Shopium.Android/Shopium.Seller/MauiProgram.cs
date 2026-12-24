using CommunityToolkit.Maui;
using Microsoft.Extensions.Logging;
using Shopium.Services;
using Shopium.ViewModels;
using Shopium.Views.Auth;
using Shopium.Views.Seller;

namespace Shopium;

public static class MauiProgram
{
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
            .AddScreens();

        return builder.Build();
    }

    private static IServiceCollection AddDataServices(this IServiceCollection services) => services
        .AddSingleton<ISellerOrderService, ApiSellerOrderService>()
        .AddSingleton<ISellerProductService, ApiSellerProductService>()
        .AddSingleton<ApiClient>()
        .AddSingleton<IAuthService, ApiAuthService>()
        .AddSingleton<IStoreService, ApiStoreService>();

    private static IServiceCollection AddAppServices(this IServiceCollection services) => services
        .AddSingleton(SecureStorage.Default)
        .AddSingleton<SessionService, SellerSession>()
        .AddSingleton<INavigator, Navigator>();

    private static IServiceCollection AddScreens(this IServiceCollection services) => services
        .AddTransient<ProfilePage>().AddTransient<ProfileViewModel>()
        .AddTransient<DashboardPage>().AddTransient<DashboardViewModel>()
        .AddTransient<SellerOrdersPage>().AddTransient<SellerOrdersViewModel>()
        .AddTransient<SellerProductsPage>().AddTransient<SellerProductsViewModel>()
        .AddTransient<ProductFormPage>().AddTransient<ProductFormViewModel>()
        .AddTransient<WelcomePage>().AddTransient<WelcomeViewModel>()
        .AddTransient<LoginPage>().AddTransient<LoginViewModel>()
        .AddTransient<SellerRegisterPage>().AddTransient<SellerRegisterViewModel>()
        .AddTransient<PendingPage>().AddTransient<PendingViewModel>();
}
