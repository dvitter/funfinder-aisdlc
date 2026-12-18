using FunFinder.Api.Data;
using FunFinder.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace FunFinder.Api.Tests.Fixtures;

/// <summary>
/// Hosts the API against a dedicated local SQL Server test database (spatial behavior must match production)
/// with deterministic data and a fixed clock. Override the server with FUNFINDER_TEST_CONNECTION.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public static readonly DateTimeOffset Now = new(2026, 6, 10, 15, 0, 0, TimeSpan.Zero); // Wed 10:00 in Chicago

    public const double OriginLat = 41.88;
    public const double OriginLng = -87.63;

    private static readonly string ConnectionString =
        Environment.GetEnvironmentVariable("FUNFINDER_TEST_CONNECTION")
        ?? "Server=.\\SQLEXPRESS;Database=FunFinder_Test;Trusted_Connection=True;TrustServerCertificate=True;";

    private static readonly SemaphoreSlim DbLock = new(1, 1);
    private static bool dbReady;

    public ApiFactory()
    {
        DbLock.Wait();
        try
        {
            if (!dbReady)
            {
                using var scope = Services.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<FunFinderDbContext>();
                db.Database.EnsureDeleted();
                db.Database.Migrate();
                TestData.Seed(db);
                dbReady = true;
            }
        }
        finally
        {
            DbLock.Release();
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        ArgumentNullException.ThrowIfNull(builder);
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:DefaultConnection", ConnectionString);
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(new FixedTimeProvider(Now));
        });
    }
}
