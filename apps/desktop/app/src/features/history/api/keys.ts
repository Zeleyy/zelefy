export const historyKeys = {
    all: ["history"] as const,

    lists: () => [...historyKeys.all, "list"] as const,
    list: (profileId: number) => [...historyKeys.lists(), profileId] as const,

    feeds: () => [...historyKeys.all, "feed"] as const,
    feed: (profileId: number) => [...historyKeys.feeds(), profileId] as const,
};
