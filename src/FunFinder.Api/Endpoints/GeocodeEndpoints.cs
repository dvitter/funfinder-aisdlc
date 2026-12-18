using FunFinder.Api.Search;

namespace FunFinder.Api.Endpoints;

internal static partial class GeocodeLog
{
    [LoggerMessage(Level = LogLevel.Warning, Message = "Geocoding provider request failed")]
    public static partial void ProviderFailed(ILogger logger);
}

public static class GeocodeEndpoints
{
    public const int MaxQueryLength = 200;
    public const string RateLimitPolicy = "geocode";
    public const int PermitsPerMinute = 20; // below the 60/min upstream throughput, so one client cannot fill the wait queue

    public static IEndpointRouteBuilder MapGeocodeEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/geocode", async (string? q, IGeocoder geocoder, ILogger<IGeocoder> logger, CancellationToken ct) =>
        {
            var query = q?.Trim();
            if (string.IsNullOrEmpty(query) || query.Length > MaxQueryLength)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["q"] = [$"q is required and may be at most {MaxQueryLength} characters."],
                });
            }

            try
            {
                return Results.Ok(await geocoder.SearchAsync(query, ct));
            }
            catch (Exception ex) when (ex is HttpRequestException || (ex is OperationCanceledException && !ct.IsCancellationRequested))
            {
                // Upstream error, or the upstream call timed out (the caller has not gone away).
                GeocodeLog.ProviderFailed(logger);
                return Results.Problem(statusCode: StatusCodes.Status502BadGateway, title: "The place lookup service is unavailable.");
            }
            catch (GeocoderBusyException)
            {
                return Results.Problem(statusCode: StatusCodes.Status429TooManyRequests, title: "Too many place lookups right now. Try again shortly.");
            }
        }).WithName("Geocode").RequireRateLimiting(RateLimitPolicy);
        return app;
    }
}
