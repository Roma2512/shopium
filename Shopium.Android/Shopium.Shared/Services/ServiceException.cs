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
    WrongPassword
}

public class ServiceException(ServiceError error) : Exception(error.ToString())
{
    public ServiceError Error { get; } = error;
}