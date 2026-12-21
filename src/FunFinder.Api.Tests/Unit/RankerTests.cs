using FunFinder.Api.Ranking;

namespace FunFinder.Api.Tests.Unit;

public class RankerTests
{
    private static readonly DateTimeOffset From = new(2026, 6, 10, 15, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset To = From.AddHours(4);
    private static readonly RankingWeights W = new();

    private static double Score(RankCandidate c, double radius = 10) => Ranker.Score(c, From, To, radius, W);

    private static RankCandidate Ev(double miles = 1, double pop = 0.5, double startH = 1) =>
        new(true, From.AddHours(startH), miles, pop, false);

    [Fact]
    public void Same_input_gives_same_score() => Assert.Equal(Score(Ev()), Score(Ev()));

    [Fact]
    public void Closer_scores_higher() => Assert.True(Score(Ev(miles: 1)) > Score(Ev(miles: 8)));

    [Fact]
    public void More_popular_scores_higher() => Assert.True(Score(Ev(pop: 0.9)) > Score(Ev(pop: 0.1)));

    [Fact]
    public void Sooner_event_scores_higher() => Assert.True(Score(Ev(startH: 0.5)) > Score(Ev(startH: 3.5)));

    [Fact]
    public void Item_at_the_radius_edge_has_zero_proximity() =>
        Assert.Equal(W.Time * Ranker.TimeFit(Ev(miles: 10), From, To) + W.Popularity * 0.5, Score(Ev(miles: 10)), 10);

    [Fact]
    public void Beyond_radius_does_not_go_negative() => Assert.Equal(Score(Ev(miles: 10)), Score(Ev(miles: 50)), 10);

    [Fact]
    public void Score_stays_between_zero_and_one()
    {
        Assert.InRange(Score(Ev(miles: 0, pop: 1, startH: 0)), 0, 1);
        Assert.InRange(Score(Ev(miles: 99, pop: 0, startH: 99)), 0, 1);
    }

    [Fact]
    public void Sight_with_unknown_hours_ranks_below_confirmed_open()
    {
        var open = new RankCandidate(false, null, 1, 0.5, false);
        var unknown = open with { HoursUnknown = true };
        Assert.True(Score(open) > Score(unknown));
    }

    [Fact]
    public void Zero_radius_does_not_throw() => Assert.True(Score(Ev(), radius: 0) >= 0);
}
