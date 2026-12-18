using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Caching.Memory;

namespace FunFinder.Api.Search;

public sealed record GeocodeResult(string Label, double Lat, double Lng);

public interface IGeocoder
{
    Task<IReadOnlyList<GeocodeResult>> SearchAsync(string query, CancellationToken ct = default);
}

/// <summary>
/// Proxies typed-place lookups to Nominatim (US only), cached for a day and throttled to one upstream call
/// per second to respect the public usage policy. Query text is never logged (privacy, FR-27).
/// </summary>
public sealed class NominatimGeocoder(HttpClient http, IMemoryCache cache) : IGeocoder
{
    private static readonly SemaphoreSlim Throttle = new(1, 1);
    private static readonly TimeSpan CacheFor = TimeSpan.FromDays(1);

    public async Task<IReadOnlyList<GeocodeResult>> SearchAsync(string query, CancellationToken ct = default)
    {
        var key = "geocode:" + query.Trim().ToLowerInvariant();
        if (cache.TryGetValue(key, out IReadOnlyList<GeocodeResult>? cached) && cached is not null)
        {
            return cached;
        }

        await Throttle.WaitAsync(ct);
        try
        {
            var url = string.Create(CultureInfo.InvariantCulture,
                $"search?format=jsonv2&limit=5&countrycodes=us&q={Uri.EscapeDataString(query)}");
            using var response = await http.GetAsync(new Uri(url, UriKind.Relative), ct);
            response.EnsureSuccessStatusCode();
            var hits = await response.Content.ReadFromJsonAsync<List<NominatimHit>>(ct) ?? [];
            var results = hits
                .Where(h => double.TryParse(h.Lat, CultureInfo.InvariantCulture, out _) && double.TryParse(h.Lon, CultureInfo.InvariantCulture, out _))
                .Select(h => new GeocodeResult(h.DisplayName ?? query, double.Parse(h.Lat!, CultureInfo.InvariantCulture), double.Parse(h.Lon!, CultureInfo.InvariantCulture)))
                .ToList();
            cache.Set(key, (IReadOnlyList<GeocodeResult>)results, CacheFor);
            await Task.Delay(TimeSpan.FromSeconds(1), ct);
            return results;
        }
        finally
        {
            Throttle.Release();
        }
    }

    private sealed record NominatimHit(
        [property: JsonPropertyName("lat")] string? Lat,
        [property: JsonPropertyName("lon")] string? Lon,
        [property: JsonPropertyName("display_name")] string? DisplayName);
}
