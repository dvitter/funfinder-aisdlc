using System.Net;
using System.Net.Http.Json;
using FunFinder.Api.Endpoints;
using FunFinder.Api.Search;
using FunFinder.Api.Tests.Fixtures;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace FunFinder.Api.Tests.Integration;

public class GeocodeApiTests : IClassFixture<ApiFactory>
{
    private sealed class StubGeocoder : IGeocoder
    {
        public Task<IReadOnlyList<GeocodeResult>> SearchAsync(string query, CancellationToken ct = default)
        {
            if (query == "boom")
            {
                throw new HttpRequestException("upstream down");
            }

            if (query == "slow")
            {
                throw new TaskCanceledException("upstream timed out");
            }

            if (query == "busy")
            {
                throw new GeocoderBusyException();
            }

            return Task.FromResult<IReadOnlyList<GeocodeResult>>([new GeocodeResult("Austin, Texas, United States", 30.27, -97.74)]);
        }
    }

    private readonly HttpClient client;

    public GeocodeApiTests(ApiFactory factory)
    {
        client = factory.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddSingleton<IGeocoder, StubGeocoder>();
        })).CreateClient();
    }

    [Fact]
    public async Task Returns_places_for_a_query()
    {
        var results = await client.GetFromJsonAsync<List<GeocodeResult>>(new Uri("/api/geocode?q=austin", UriKind.Relative));
        Assert.Equal("Austin, Texas, United States", Assert.Single(results!).Label);
    }

    [Theory]
    [InlineData("")]
    [InlineData("%20%20")]
    public async Task Blank_query_is_rejected(string q)
    {
        var response = await client.GetAsync(new Uri($"/api/geocode?q={q}", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Overlong_query_is_rejected()
    {
        var response = await client.GetAsync(new Uri($"/api/geocode?q={new string('a', 201)}", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Upstream_failure_becomes_502()
    {
        var response = await client.GetAsync(new Uri("/api/geocode?q=boom", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadGateway, response.StatusCode);
    }

    [Fact]
    public async Task Upstream_timeout_becomes_502()
    {
        var response = await client.GetAsync(new Uri("/api/geocode?q=slow", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadGateway, response.StatusCode);
    }

    [Fact]
    public async Task Busy_lookup_service_becomes_429()
    {
        var response = await client.GetAsync(new Uri("/api/geocode?q=busy", UriKind.Relative));
        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
    }

    [Fact]
    public async Task Requests_over_the_rate_limit_are_refused()
    {
        HttpStatusCode last = default;
        for (var i = 0; i < GeocodeEndpoints.PermitsPerMinute + 1; i++)
        {
            using var response = await client.GetAsync(new Uri("/api/geocode?q=austin", UriKind.Relative));
            last = response.StatusCode;
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, last);
        using var refused = await client.GetAsync(new Uri("/api/geocode?q=austin", UriKind.Relative));
        Assert.Equal("application/problem+json", refused.Content.Headers.ContentType?.MediaType);
    }
}

public sealed class CapturingLoggerProvider : ILoggerProvider
{
    public List<string> Messages { get; } = [];

    public ILogger CreateLogger(string categoryName) => new CaptureLogger(this);

    public void Dispose()
    {
    }

    private sealed class CaptureLogger(CapturingLoggerProvider owner) : ILogger
    {
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            lock (owner.Messages)
            {
                owner.Messages.Add(formatter(state, exception));
            }
        }
    }
}

public class GeocodeLoggingTests : IClassFixture<ApiFactory>
{
    private sealed class OkHandler : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("[]") });
    }

    private readonly ApiFactory factory;

    public GeocodeLoggingTests(ApiFactory factory) => this.factory = factory;

    [Fact]
    public async Task Typed_place_is_never_written_to_the_logs()
    {
        var logs = new CapturingLoggerProvider();
        using var app = factory.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddLogging(l => l.AddProvider(logs));
            s.AddHttpClient<IGeocoder, NominatimGeocoder>().ConfigurePrimaryHttpMessageHandler(() => new OkHandler());
        }));
        using var client = app.CreateClient();

        using var response = await client.GetAsync(new Uri("/api/geocode?q=secret-hideout-lane", UriKind.Relative));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        lock (logs.Messages)
        {
            Assert.DoesNotContain(logs.Messages, m => m.Contains("secret-hideout-lane", StringComparison.OrdinalIgnoreCase));
        }
    }
}

public class NominatimGeocoderTests
{
    private sealed class FakeHandler(string json) : HttpMessageHandler
    {
        public int Calls { get; private set; }
        public string? UserAgent { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Calls++;
            UserAgent = request.Headers.UserAgent.ToString();
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(json) });
        }
    }

    [Fact]
    public async Task Parses_results_and_caches_repeat_queries()
    {
        var handler = new FakeHandler("""[{"lat":"30.2711","lon":"-97.7437","display_name":"Austin, Texas"},{"lat":"x","lon":"y","display_name":"bad"}]""");
        using var http = new HttpClient(handler) { BaseAddress = new Uri("https://example.test/") };
        http.DefaultRequestHeaders.UserAgent.ParseAdd("FunFinder-Test/1.0");
        using var cache = new Microsoft.Extensions.Caching.Memory.MemoryCache(new Microsoft.Extensions.Caching.Memory.MemoryCacheOptions());
        var geocoder = new NominatimGeocoder(http, cache);

        var first = await geocoder.SearchAsync("Austin");
        var second = await geocoder.SearchAsync(" austin ");

        var hit = Assert.Single(first);
        Assert.Equal(30.2711, hit.Lat);
        Assert.Equal(-97.7437, hit.Lng);
        Assert.Equal(first, second);
        Assert.Equal(1, handler.Calls);
        Assert.Equal("FunFinder-Test/1.0", handler.UserAgent);
    }

    [Fact]
    public async Task Concurrent_requests_for_the_same_query_call_upstream_once()
    {
        var handler = new FakeHandler("""[{"lat":"30.2711","lon":"-97.7437","display_name":"Austin, Texas"}]""");
        using var http = new HttpClient(handler) { BaseAddress = new Uri("https://example.test/") };
        using var cache = new Microsoft.Extensions.Caching.Memory.MemoryCache(new Microsoft.Extensions.Caching.Memory.MemoryCacheOptions());
        var geocoder = new NominatimGeocoder(http, cache);

        await Task.WhenAll(geocoder.SearchAsync("dedupe-me"), geocoder.SearchAsync("dedupe-me"), geocoder.SearchAsync("dedupe-me"));

        Assert.Equal(1, handler.Calls);
    }

    [Fact]
    public async Task Works_with_a_size_limited_cache_and_drops_entries_beyond_the_limit()
    {
        var handler = new FakeHandler("""[{"lat":"30.2711","lon":"-97.7437","display_name":"Austin, Texas"}]""");
        using var http = new HttpClient(handler) { BaseAddress = new Uri("https://example.test/") };
        using var cache = new Microsoft.Extensions.Caching.Memory.MemoryCache(
            new Microsoft.Extensions.Caching.Memory.MemoryCacheOptions { SizeLimit = 1 });
        var geocoder = new NominatimGeocoder(http, cache);

        await geocoder.SearchAsync("one");
        await geocoder.SearchAsync("two");

        Assert.Equal(1, cache.Count);
    }

    [Fact]
    public async Task Failed_upstream_call_still_spaces_the_next_call()
    {
        var handler = new FailingThenOkHandler();
        using var http = new HttpClient(handler) { BaseAddress = new Uri("https://example.test/") };
        using var cache = new Microsoft.Extensions.Caching.Memory.MemoryCache(new Microsoft.Extensions.Caching.Memory.MemoryCacheOptions());
        var geocoder = new NominatimGeocoder(http, cache);

        await Assert.ThrowsAsync<HttpRequestException>(() => geocoder.SearchAsync("fail-first"));
        await geocoder.SearchAsync("then-ok");

        Assert.True(handler.GapBetweenCalls >= TimeSpan.FromMilliseconds(900), $"Gap was {handler.GapBetweenCalls}");
    }

    private sealed class FailingThenOkHandler : HttpMessageHandler
    {
        private DateTimeOffset? firstCall;

        public TimeSpan GapBetweenCalls { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            if (firstCall is null)
            {
                firstCall = DateTimeOffset.UtcNow;
                return Task.FromResult(new HttpResponseMessage(HttpStatusCode.InternalServerError));
            }

            GapBetweenCalls = DateTimeOffset.UtcNow - firstCall.Value;
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("[]") });
        }
    }
}
