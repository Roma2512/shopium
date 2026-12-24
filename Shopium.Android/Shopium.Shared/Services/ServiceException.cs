namespace Shopium.Services;

public enum ServiceError
{
    InvalidCredentials,
    UsernameTaken,
    SessionExpired,
    NotFound,
    Network,
    Server,
    Unknown,
    UsernameLength,
    UsernameHasAt,
    PasswordTooShort,
    InvalidEmail,
    EmailTaken,
    WrongPassword,
    ReviewDuplicate,
    ReviewNotDelivered,
    BadStoreName,
    BadPrice,
    BadStock,
    StorePending
}

public class ServiceException(ServiceError error) : Exception(error.ToString())
{
    public ServiceError Error { get; } = error;
}