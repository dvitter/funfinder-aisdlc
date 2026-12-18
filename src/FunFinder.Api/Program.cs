using FunFinder.Api.Data;
using FunFinder.Api.Endpoints;
using FunFinder.Api.Ranking;
using FunFinder.Api.Search;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Logging.AddJsonConsole(o => o.IncludeScopes = true);
builder.Services.AddOpenApi();
builder.Services.AddDbContext<FunFinderDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        sql => sql.UseNetTopologySuite()));
builder.Services.AddProblemDetails();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton(builder.Configuration.GetSection("Ranking").Get<RankingWeights>() ?? new RankingWeights());
builder.Services.AddScoped<ItemSearch>();
builder.Services.AddMemoryCache(o => o.SizeLimit = NominatimGeocoder.CacheEntryLimit);
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy(GeocodeEndpoints.RateLimitPolicy, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = GeocodeEndpoints.PermitsPerMinute,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));
});
builder.Services.AddHttpClient<IGeocoder, NominatimGeocoder>(client =>
{
    client.BaseAddress = new Uri(builder.Configuration["Geocoding:BaseUrl"] ?? "https://nominatim.openstreetmap.org/");
    client.DefaultRequestHeaders.UserAgent.ParseAdd(builder.Configuration["Geocoding:UserAgent"] ?? "FunFinder/1.0");
    client.Timeout = TimeSpan.FromSeconds(10);
});
builder.Services.AddHealthChecks();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.Use(async (context, next) =>
{
    var requestId = context.TraceIdentifier;
    context.Response.Headers["X-Request-Id"] = requestId;
    var logger = context.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("Request");
    using (logger.BeginScope(new Dictionary<string, object> { ["RequestId"] = requestId }))
    {
        await next();
    }
});

app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<FunFinderDbContext>();
    await db.Database.MigrateAsync();
    await SeedData.SeedDevelopmentItemsAsync(db, DateTimeOffset.UtcNow);
}

app.UseHttpsRedirection();
app.UseCors();
app.UseRateLimiter();

app.MapHealthChecks("/api/health");
app.MapCategoryEndpoints();
app.MapItemEndpoints();
app.MapGeocodeEndpoints();

app.Run();

public partial class Program;
