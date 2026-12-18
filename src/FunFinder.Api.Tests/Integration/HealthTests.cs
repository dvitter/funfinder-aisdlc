using System.Net;
using FunFinder.Api.Tests.Fixtures;

namespace FunFinder.Api.Tests.Integration;

public class HealthTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Health_returns_ok()
    {
        using var client = factory.CreateClient();
        var response = await client.GetAsync(new Uri("/api/health", UriKind.Relative));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Responses_carry_a_request_id()
    {
        using var client = factory.CreateClient();
        var response = await client.GetAsync(new Uri("/api/health", UriKind.Relative));
        Assert.True(response.Headers.Contains("X-Request-Id"));
    }
}
