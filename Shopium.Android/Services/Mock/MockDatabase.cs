using Shopium.Models;

namespace Shopium.Services.Mock;

public class MockDatabase
{
    private const string DemoPassword = "1234";

    public MockDatabase()
    {
        AddUser("buyer", DemoPassword, UserRole.Customer);
        AddUser("admin", DemoPassword, UserRole.Admin);

        var techno = AddStore("techno", "ТехноМир", "Смартфоны и компьютерная техника",
            "Хельсинки, Алексантеринкату, 15", StoreStatus.Active);
        var audio = AddStore("audio", "Звук", "Наушники и колонки",
            "Эспоо, Отакаари, 3", StoreStatus.Active);
        var office = AddStore("office", "Офис Плюс", "Всё для рабочего места",
            "Вантаа, Тиккуриланти, 11", StoreStatus.Active);
        AddStore("newshop", "Новый магазин", "Ждёт проверки администратором",
            "Тампере, Хямеэнкату, 7", StoreStatus.Pending);

        Categories =
        [
            new() { Id = 1, Name = "Смартфоны" },
            new() { Id = 2, Name = "Аудио" },
            new() { Id = 3, Name = "Компьютерная периферия" },
            new() { Id = 4, Name = "Для дома и офиса" }
        ];

        AddProduct(techno, 1, "Смартфон Nord 5", "Экран 6,5 дюйма, 128 ГБ, две камеры", 299m, 7, 41);
        AddProduct(techno, 1, "Смартфон Nord 5 Pro", "Экран 6,7 дюйма, 256 ГБ, быстрая зарядка", 449m, 3, 18);
        AddProduct(techno, 3, "Монитор 24\"", "IPS, Full HD, регулируемая подставка", 139.90m, 5, 12);
        AddProduct(techno, 3, "Веб-камера HD", "1080p, встроенный микрофон", 34.50m, 12, 27);
        AddProduct(techno, 1, "Чехол для Nord 5", "Силиконовый, прозрачный", 9.90m, 40, 63);
        AddProduct(audio, 2, "Наушники Air", "Беспроводные, до 24 часов с кейсом", 49m, 15, 88);
        AddProduct(audio, 2, "Наушники Studio", "Накладные, активное шумоподавление", 119m, 4, 22);
        AddProduct(audio, 2, "Колонка Mini", "Портативная, защита от брызг", 29.90m, 20, 54);
        AddProduct(audio, 2, "Микрофон USB", "Для звонков и записи голоса", 59m, 0, 9);
        AddProduct(office, 3, "Клавиатура Type", "Механическая, русская раскладка", 39m, 9, 35);
        AddProduct(office, 3, "Мышь Silent", "Беспроводная, бесшумные кнопки", 17.50m, 30, 71);
        AddProduct(office, 4, "Лампа настольная", "Три режима яркости, питание от USB", 24m, 11, 16);
        AddProduct(office, 4, "Подставка для ноутбука", "Алюминиевая, складная", 27.90m, 8, 30);
        AddProduct(office, 4, "Сетевой фильтр", "Пять розеток, два порта USB", 19.90m, 25, 44);

        foreach (var id in new[] { 2, 6, 10, 13 })
            Products[id - 1].IsFeatured = true;

        AddProduct(office, 4, "Органайзер", "Ещё не опубликован", 12m, 10, 0, ProductStatus.Draft);
    }

    public List<(User User, string Password)> Users { get; } = [];
    public List<Store> Stores { get; } = [];
    public List<Category> Categories { get; }
    public List<Product> Products { get; } = [];

    public User AddUser(string username, string password, UserRole role)
    {
        if (Users.Any(u => u.User.Username.Equals(username, StringComparison.OrdinalIgnoreCase)))
            throw new ServiceException(ServiceError.UsernameTaken);

        var user = new User { Id = Users.Count + 1, Username = username, Role = role };
        Users.Add((user, password));
        return user;
    }

    public Store AddStore(User seller, string name, string description, string address, StoreStatus status)
    {
        var store = new Store
        {
            Id = Stores.Count + 1,
            SellerId = seller.Id,
            SellerName = seller.Username,
            Name = name,
            Description = description,
            Address = address,
            Status = status
        };
        Stores.Add(store);
        return store;
    }

    private Store AddStore(string username, string name, string description, string address, StoreStatus status) =>
        AddStore(AddUser(username, DemoPassword, UserRole.Seller), name, description, address, status);

    private void AddProduct(Store store, int categoryId, string name, string description,
        decimal price, int stock, int sold, ProductStatus status = ProductStatus.Active)
    {
        Products.Add(new Product
        {
            Id = Products.Count + 1,
            StoreId = store.Id,
            StoreName = store.Name,
            SellerName = store.SellerName,
            CategoryId = categoryId,
            Name = name,
            Description = description,
            Price = price,
            Stock = stock,
            SoldCount = sold,
            Status = status
        });
    }
}
