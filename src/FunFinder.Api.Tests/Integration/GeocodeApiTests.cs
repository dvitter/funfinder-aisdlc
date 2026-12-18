using System.Net;
using System.Net.Http.Json;
using FunFinder.Api.Search;
using FunFinder.Api.Tests.Fixtures;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;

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
}
