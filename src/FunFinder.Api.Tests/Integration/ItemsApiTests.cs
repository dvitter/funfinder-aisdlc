using System.Net;
using System.Net.Http.Json;
using FunFinder.Api.Endpoints;
using FunFinder.Api.Search;
using FunFinder.Api.Tests.Fixtures;
using Microsoft.Extensions.DependencyInjection;

namespace FunFinder.Api.Tests.Integration;

public class ItemsApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Origin = "lat=41.88&lng=-87.63";
    private const string Window = "from=2026-06-10T15:00:00Z&to=2026-06-10T19:00:00Z";

    private async Task<SearchResult> SearchAsync(string extra = "", int pageSize = 50, int page = 1)
    {
        using var client = factory.CreateClient();
        var response = await client.GetAsync(new Uri($"/api/items?{Origin}&{Window}&radiusMiles=6&pageSize={pageSize}&page={page}{extra}", UriKind.Relative));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<SearchResult>())!;
    }

    private async Task<List<string>> TitlesAsync(string extra = "") => (await SearchAsync(extra)).Items.Select(i => i.Title).ToList();

    [Fact]
    public async Task Events_are_filtered_by_time_window_including_boundaries()
    {
        var titles = await TitlesAsync();
        Assert.Contains("E in window", titles);
        Assert.Contains("E in progress", titles);
        Assert.Contains("E starts exactly at end", titles);
        Assert.DoesNotContain("E ended before", titles);
        Assert.DoesNotContain("E starts after", titles);
    }

    [Fact]
    public async Task Items_are_filtered_by_radius_just_inside_and_outside()
    {
        var titles = await TitlesAsync();
        Assert.Contains("E inside radius", titles);
        Assert.DoesNotContain("E outside radius", titles);
        Assert.DoesNotContain("S outside radius", titles);
    }

    [Fact]
    public async Task Every_result_lies_within_the_radius()
    {
        var result = await SearchAsync();
        Assert.All(result.Items, i => Assert.True(i.DistanceMiles <= 6));
    }

    [Fact]
    public async Task Default_radius_is_25_miles_and_distances_are_in_miles()
    {
        using var client = factory.CreateClient();
        var response = await client.GetAsync(new Uri($"/api/items?{Origin}&{Window}&pageSize=50", UriKind.Relative));
        response.EnsureSuccessStatusCode();
        var result = (await response.Content.ReadFromJsonAsync<SearchResult>())!;

        var near = result.Items.Single(i => i.Title == "E at 20 miles");
        Assert.InRange(near.DistanceMiles, 19.5, 20.5);
        Assert.DoesNotContain(result.Items, i => i.Title == "E at 30 miles");
        Assert.All(result.Items, i => Assert.True(i.DistanceMiles <= 25));
    }

    [Fact]
    public async Task Sights_are_filtered_by_opening_hours()
    {
        var result = await SearchAsync();
        var titles = result.Items.Select(i => i.Title).ToList();
        Assert.Contains("S always open", titles);
        Assert.Contains("S open weekdays", titles);
        Assert.DoesNotContain("S closed evenings", titles);
        Assert.DoesNotContain("S closed weekends", titles);

        // Unknown hours are shown, and flagged as unknown.
        Assert.Equal("unknown", result.Items.Single(i => i.Title == "S unparseable hours").OpenStatus);
        Assert.Equal("unknown", result.Items.Single(i => i.Title == "S hours without zone").OpenStatus);
        Assert.Equal("open", result.Items.Single(i => i.Title == "S open weekdays").OpenStatus);
    }

    [Fact]
    public async Task Unapproved_items_are_never_returned()
    {
        var titles = await TitlesAsync();
        Assert.DoesNotContain("E hidden", titles);
        Assert.DoesNotContain("E pending", titles);
    }

    [Fact]
    public async Task Category_filter_restricts_results()
    {
        using var client = factory.CreateClient();
        var categories = (await client.GetFromJsonAsync<List<CategoryDto>>(new Uri("/api/categories", UriKind.Relative)))!;
        var food = categories.Single(c => c.Name == "Food & drink");

        var result = await SearchAsync($"&categories={food.Id}");
        Assert.NotEmpty(result.Items);
        Assert.All(result.Items, i => Assert.Equal(food.Id, i.CategoryId));
        Assert.Contains(result.Items, i => i.Title == "E food");
    }

    [Fact]
    public async Task Results_are_sorted_by_score_descending_and_paged()
    {
        var all = await SearchAsync();
        Assert.Equal(all.Items.OrderByDescending(i => i.Score).Select(i => i.Score), all.Items.Select(i => i.Score));

        var first = await SearchAsync(pageSize: 1, page: 1);
        var second = await SearchAsync(pageSize: 1, page: 2);
        Assert.Single(first.Items);
        Assert.Equal(all.Total, first.Total);
        Assert.False(all.Truncated);
        Assert.Equal(all.Items[0].Id, first.Items[0].Id);
        Assert.Equal(all.Items[1].Id, second.Items[0].Id);
    }

    [Theory]
    [InlineData("lng=-87.63")]
    [InlineData("lat=95&lng=-87.63")]
    [InlineData("lat=41.88&lng=-87.63&radiusMiles=0")]
    [InlineData("lat=41.88&lng=-87.63&radiusMiles=101")]
    [InlineData("lat=41.88&lng=-87.63&from=2026-06-10T19:00:00Z&to=2026-06-10T15:00:00Z")]
    [InlineData("lat=41.88&lng=-87.63&from=2026-01-01T00:00:00Z&to=2026-06-10T15:00:00Z")]
    [InlineData("lat=41.88&lng=-87.63&page=0")]
    [InlineData("lat=41.88&lng=-87.63&pageSize=51")]
    public async Task Invalid_queries_return_validation_problem(string query)
    {
        using var client = factory.CreateClient();
        var response = await client.GetAsync(new Uri($"/api/items?{query}", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Item_detail_returns_attribution_and_source_link()
    {
        var hit = (await SearchAsync()).Items.First(i => i.Title == "E in window");
        using var client = factory.CreateClient();
        var detail = await client.GetFromJsonAsync<ItemDetail>(new Uri($"/api/items/{hit.Id}", UriKind.Relative));
        Assert.Equal("E in window", detail!.Title);
        Assert.Equal("Test attribution", detail.SourceAttribution);
        Assert.Equal("https://example.com/e", detail.SourceUrl);
    }

    [Fact]
    public async Task Item_detail_is_404_for_missing_and_unapproved_items()
    {
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(new Uri("/api/items/999999", UriKind.Relative))).StatusCode);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FunFinder.Api.Data.FunFinderDbContext>();
        var hiddenId = db.Items.Single(i => i.Title == "E hidden").Id;
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(new Uri($"/api/items/{hiddenId}", UriKind.Relative))).StatusCode);
    }

    [Fact]
    public async Task Categories_returns_the_eight_defaults()
    {
        using var client = factory.CreateClient();
        var categories = (await client.GetFromJsonAsync<List<CategoryDto>>(new Uri("/api/categories", UriKind.Relative)))!;
        Assert.Equal(8, categories.Count);
    }
}
