using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Caching.Memory;

namespace FunFinder.Api.Search;

public sealed record GeocodeResult(string Label, double Lat, double Lng);

/// <summary>Too many lookups are already waiting for the upstream service.</summary>
public sealed class GeocoderBusyException() : Exception("The place lookup service is busy.");

public interface IGeocoder
{
    Task<IReadOnlyList<GeocodeResult>> SearchAsync(string query, CancellationToken ct = default);
}

/// <summary>
/// Proxies typed-place lookups to Nominatim (US only), cached for a day (bounded cache) and throttled to one upstream call
/// per second, with a capped wait queue to respect the public usage policy. Query text is never logged (privacy, FR-27).
/// </summary>
public sealed class NominatimGeocoder(HttpClient http, IMemoryCache cache) : IGeocoder
{
    /// <summary>Entries the geocode cache may hold (each entry has size 1); the host sets <c>SizeLimit</c> to this.</summary>
    public const int CacheEntryLimit = 5000;

    /// <summary>Most requests allowed to wait for the upstream throttle; more are refused instead of queued.</summary>
    public const int MaxQueued = 10;

    private static readonly TimeSpan CacheFor = TimeSpan.FromDays(1);
    private static readonly TimeSpan MinGap = TimeSpan.FromSeconds(1);
    private static readonly SemaphoreSlim Gate = new(1, 1);
    private static int waiting;
    private static DateTimeOffset nextCallAt = DateTimeOffset.MinValue;

    public async Task<IReadOnlyList<GeocodeResult>> SearchAsync(string query, CancellationToken ct = default)
    {
        var key = "geocode:" + query.Trim().ToLowerInvariant();
        if (cache.TryGetValue(key, out IReadOnlyList<GeocodeResult>? cached) && cached is not null)
        {
            return cached;
        }

        if (Interlocked.Increment(ref waiting) > MaxQueued)
        {
            Interlocked.Decrement(ref waiting);
            throw new GeocoderBusyException();
        }

        try
        {
            await Gate.WaitAsync(ct);
        }
        finally
        {
            Interlocked.Decrement(ref waiting);
        }

        try
        {
            // Another request for the same query may have filled the cache while this one waited.
            if (cache.TryGetValue(key, out cached) && cached is not null)
            {
                return cached;
            }

            // Space upstream calls at least MinGap apart, whether or not the previous call succeeded.
            var wait = nextCallAt - DateTimeOffset.UtcNow;
            if (wait > TimeSpan.Zero)
            {
                await Task.Delay(wait, ct);
            }

            nextCallAt = DateTimeOffset.UtcNow + MinGap;

            var url = string.Create(CultureInfo.InvariantCulture,
                $"search?format=jsonv2&limit=5&countrycodes=us&q={Uri.EscapeDataString(query)}");
            using var response = await http.GetAsync(new Uri(url, UriKind.Relative), ct);
            response.EnsureSuccessStatusCode();
            var hits = await response.Content.ReadFromJsonAsync<List<NominatimHit>>(ct) ?? [];
            var results = new List<GeocodeResult>();
            foreach (var h in hits)
            {
                if (double.TryParse(h.Lat, CultureInfo.InvariantCulture, out var lat)
                    && double.TryParse(h.Lon, CultureInfo.InvariantCulture, out var lng))
                {
                    results.Add(new GeocodeResult(h.DisplayName ?? query, lat, lng));
                }
            }

            cache.Set(key, (IReadOnlyList<GeocodeResult>)results, new MemoryCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = CacheFor,
                Size = 1,
            });
            return results;
        }
        finally
        {
            Gate.Release();
        }
    }

    private sealed record NominatimHit(
        [property: JsonPropertyName("lat")] string? Lat,
        [property: JsonPropertyName("lon")] string? Lon,
        [property: JsonPropertyName("display_name")] string? DisplayName);
}
