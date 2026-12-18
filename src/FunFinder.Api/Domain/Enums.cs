namespace FunFinder.Api.Domain;

public enum ItemType { Event = 0, Sight = 1 }

public enum ItemStatus { Pending = 0, Approved = 1, Rejected = 2, Hidden = 3, Expired = 4 }

public enum SourceKind { Api = 0, UserSubmitted = 1 }
