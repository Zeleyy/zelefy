export const formatHistoryDate = (date: Date, locale: string, t: (key: string) => string) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    const diffDays = Math.round((today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return t("common.date.today");
    if (diffDays === 1) return t("common.date.yesterday");

    return date.toLocaleDateString(locale, {
        day: "numeric",
        month: "long",
        ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
    });
};
