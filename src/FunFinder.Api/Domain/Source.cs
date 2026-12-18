namespace FunFinder.Api.Domain;

public class Source
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public SourceKind Kind { get; set; }
    public string? Attribution { get; set; }
    public bool TermsReviewed { get; set; }
}
